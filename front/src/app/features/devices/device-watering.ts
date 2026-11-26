import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { interval, map } from 'rxjs';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  DeviceDto,
  DeviceState,
  DeviceWateringSettings,
  hasFreshState,
} from './models/device.model';
import { DeviceApiService, deviceError } from './services/device-api.service';

@Component({
  selector: 'app-device-watering',
  imports: [FormsModule],
  templateUrl: './device-watering.html',
  styleUrls: ['./device-monitor.css', './device-watering.css'],
})
export class DeviceWatering {
  readonly device = input.required<DeviceDto>();
  readonly mode = input<'overview' | 'settings'>('overview');
  readonly refresh = output<void>();
  private readonly api = inject(DeviceApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly now = toSignal(interval(1000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });
  readonly state = computed(() => this.device().state ?? null);
  readonly reported = computed(() => this.state()?.settings.watering ?? null);
  readonly runtime = computed(() => this.state()?.watering ?? null);
  readonly ready = computed(
    () =>
      hasFreshState(this.device(), this.now()) &&
      this.runtime()?.bootComplete &&
      this.runtime()?.hardwareEnabled &&
      !this.state()?.service &&
      !this.state()?.persistenceFault,
  );
  readonly slots = computed(() => this.device().assignments ?? []);
  readonly dirty = signal(false);
  readonly busy = signal(false);
  readonly pendingRevision = signal<number | null>(null);
  readonly base = signal<DeviceState | null>(null);
  readonly message = signal('');
  readonly error = signal('');
  readonly conflict = computed(() => {
    const a = this.base(),
      b = this.state();
    return (
      this.dirty() &&
      a &&
      b &&
      (a.bootId !== b.bootId ||
        a.settings.epoch !== b.settings.epoch ||
        a.settings.revision !== b.settings.revision)
    );
  });
  readonly cooldown = computed(() => Math.ceil((this.runtime()?.cooldownMs ?? 0) / 1000));
  private pendingTimer?: ReturnType<typeof setTimeout>;
  private deviceId = '';
  draft: DeviceWateringSettings = {
    automatic: false,
    armed: false,
    configured: false,
    pumpPlant: 0,
    soilMin: 30,
    soilMax: 75,
    pulseMs: 2000,
    restMs: 120000,
    tankCalibrated: false,
  };
  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.pendingTimer));
    effect(() => {
      const device = this.device(),
        state = device.state,
        settings = state?.settings.watering;
      untracked(() => {
        if (device.id !== this.deviceId) {
          this.deviceId = device.id;
          this.dirty.set(false);
          this.busy.set(false);
          this.pendingRevision.set(null);
          this.message.set('');
          this.error.set('');
          clearTimeout(this.pendingTimer);
        }
        if (!state || !settings) return;
        const pending = this.pendingRevision();
        if (pending !== null) {
          if (
            state.bootId !== this.base()?.bootId ||
            state.settings.epoch !== this.base()?.settings.epoch
          ) {
            this.pendingRevision.set(null);
            this.error.set('El equipo reinició. Revisá su estado actual.');
          } else if (state.settings.revision < pending) return;
          else {
            this.pendingRevision.set(null);
            clearTimeout(this.pendingTimer);
            this.message.set('Configuración confirmada por el equipo.');
          }
        }
        if (!this.dirty() && !this.busy()) {
          this.draft = { ...settings };
          this.base.set(state);
        }
      });
    });
  }
  changed() {
    this.dirty.set(true);
    this.message.set('');
    this.error.set('');
  }
  reload() {
    const state = this.state();
    if (state?.settings.watering) {
      this.draft = { ...state.settings.watering };
      this.base.set(state);
    }
    this.dirty.set(false);
    this.pendingRevision.set(null);
    clearTimeout(this.pendingTimer);
    this.error.set('');
  }
  status() {
    const s = this.runtime();
    if (!s) return 'Esperando firmware con control de riego';
    return {
      idle: 'Sin riego activo',
      running: 'Salida de riego activa',
      blocked: 'Intento bloqueado',
      interrupted: 'Riego interrumpido',
      completed: 'Tiempo de activación completado',
      cancelled: 'Intento cancelado',
    }[s.status];
  }
  reason() {
    const code = this.runtime()?.code ?? 'idle';
    const labels: Record<string, string> = {
      starting: 'El equipo está iniciando.',
      not_armed: 'El riego está deshabilitado.',
      no_profile: 'Guardá la configuración de riego.',
      unassigned: 'Asigná una planta a la posición conectada a la bomba.',
      soil_invalid: 'Revisá el sensor de suelo de la planta con riego.',
      tank_invalid: 'Revisá la lectura y calibración del depósito.',
      tank_low: 'El depósito no tiene un nivel seguro.',
      cooldown: 'Esperando la pausa entre riegos.',
      hour_limit: 'Se alcanzó el límite de activación por hora.',
      storage_error: 'Error guardando los límites de seguridad.',
      service_active: 'El riego se detuvo al entrar a servicio.',
      configuration_changed: 'La configuración cambió durante el riego.',
      timer_error: 'El temporizador de seguridad no está disponible.',
    };
    return labels[code] ?? '';
  }
  can(action: 'start' | 'stop' | 'retry') {
    if (!this.ready() || this.busy() || this.pendingRevision() !== null) return false;
    if (action === 'stop') return !!(this.state()?.pump || this.runtime()?.retryAvailable);
    const w = this.reported();
    return !!(
      w?.armed &&
      w.configured &&
      this.slots().some((slot) => slot.channel === w.pumpPlant) &&
      this.state()?.settings.enabled?.[w.pumpPlant] === true &&
      !this.state()?.pump &&
      this.cooldown() === 0 &&
      (action === 'retry'
        ? this.runtime()?.retryAvailable
        : !w.automatic && !this.runtime()?.retryAvailable)
    );
  }
  save() {
    const state = this.base();
    if (
      !state ||
      !this.ready() ||
      this.state()?.pump ||
      this.busy() ||
      this.conflict() ||
      !this.dirty() ||
      this.pendingRevision() !== null
    )
      return;
    const d = this.draft;
    if (
      ![d.pumpPlant, d.soilMin, d.soilMax, d.pulseMs, d.restMs].every(Number.isInteger) ||
      d.pumpPlant < 0 ||
      d.pumpPlant > 3 ||
      d.soilMin < 5 ||
      d.soilMin > 85 ||
      d.soilMax > 100 ||
      d.soilMin + 3 >= d.soilMax ||
      d.pulseMs < 200 ||
      d.pulseMs > 10000 ||
      d.restMs < 60000 ||
      d.restMs > 3600000
    ) {
      this.error.set('Revisá los rangos de suelo, duración y pausa.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    const id = this.device().id;
    this.api
      .configureWatering(id, {
        bootId: state.bootId,
        epoch: state.settings.epoch,
        expectedRevision: state.settings.revision,
        automatic: d.automatic,
        armed: d.armed,
        pumpPlant: d.pumpPlant,
        soilMin: d.soilMin,
        soilMax: d.soilMax,
        pulseMs: d.pulseMs,
        restMs: d.restMs,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ack) => {
          if (this.device().id !== id) return;
          this.pendingRevision.set(ack.revision);
          this.busy.set(false);
          this.dirty.set(false);
          this.message.set('El equipo aceptó los ajustes. Esperando el estado actualizado.');
          this.pendingTimer = setTimeout(() => {
            if (this.pendingRevision() !== null) {
              this.pendingRevision.set(null);
              this.error.set(
                'No llegó el estado actualizado. Revisá los valores antes de volver a guardar.',
              );
              this.dirty.set(true);
            }
          }, 12000);
          this.refresh.emit();
        },
        error: (e) => {
          if (this.device().id !== id) return;
          this.busy.set(false);
          this.error.set(deviceError(e));
          this.refresh.emit();
        },
      });
  }
  command(action: 'start' | 'stop' | 'retry') {
    const state = this.state();
    if (!state || !this.can(action)) return;
    this.busy.set(true);
    this.error.set('');
    const id = this.device().id;
    this.api
      .wateringCommand(id, action, {
        bootId: state.bootId,
        epoch: state.settings.epoch,
        expectedRevision: state.settings.revision,
        ...(action === 'start' ? { durationMs: this.reported()?.pulseMs } : {}),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (this.device().id !== id) return;
          this.busy.set(false);
          this.message.set('Orden aceptada por el ESP32. Esperando su estado actualizado.');
          this.refresh.emit();
        },
        error: (e) => {
          if (this.device().id !== id) return;
          this.busy.set(false);
          this.error.set(deviceError(e));
          this.refresh.emit();
        },
      });
  }
}
