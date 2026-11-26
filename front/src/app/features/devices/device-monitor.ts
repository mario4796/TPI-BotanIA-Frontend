import { DeviceHelpTip } from './device-help-tip';
import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { interval, map } from 'rxjs';
import {
  DeviceDto,
  DeviceSettings,
  DeviceSettingsPatch,
  DeviceState,
  hasFreshState,
  SOIL_DRY_THRESHOLD,
} from './models/device.model';
import { DeviceApiService, deviceError } from './services/device-api.service';

const editable = [
  'ledBrightness',
  'logoBrightness',
  'screenBrightness',
  'logoColor',
  'logoEffect',
  'buzzer',
  'dimSec',
] as const;

@Component({
  selector: 'app-device-monitor',
  imports: [FormsModule, DatePipe, DeviceHelpTip],
  templateUrl: './device-monitor.html',
  styleUrl: './device-monitor.css',
})
export class DeviceMonitor {
  readonly muteOpen = signal(false);
  @ViewChild('muteDialog') muteDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild('soundToggle') soundToggle?: ElementRef<HTMLInputElement>;
  confirmSoundDisable(event: Event) {
    if (!this.draft.buzzer) return;
    event.preventDefault();
    this.muteOpen.set(true);
    const dialog = this.muteDialog?.nativeElement;
    if (dialog?.showModal) dialog.showModal();
    else dialog?.setAttribute('open', '');
  }
  closeMute(confirm = false) {
    this.muteOpen.set(false);
    if (confirm) {
      this.draft.buzzer = false;
      this.changed();
    }
    const dialog = this.muteDialog?.nativeElement;
    if (dialog?.close) dialog.close();
    else dialog?.removeAttribute('open');
    this.soundToggle?.nativeElement.focus();
  }
  readonly dryThreshold = SOIL_DRY_THRESHOLD;
  readonly device = input.required<DeviceDto>();
  readonly mode = input<'overview' | 'settings'>('overview');
  readonly refresh = output<void>();
  private readonly api = inject(DeviceApiService);
  private readonly destroyRef = inject(DestroyRef);
  private initializedId = '';
  private readonly now = toSignal(interval(1000).pipe(map(() => Date.now())), {
    initialValue: Date.now(),
  });
  readonly state = computed(() => this.device().state ?? null);
  readonly fresh = computed(() => hasFreshState(this.device(), this.now()));
  readonly dirty = signal(false);
  readonly saving = signal(false);
  readonly message = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly base = signal<DeviceState | null>(null);
  readonly conflict = computed(() => {
    const a = this.base(),
      b = this.state();
    return !!(
      this.dirty() &&
      a &&
      b &&
      (a.bootId !== b.bootId ||
        a.settings.epoch !== b.settings.epoch ||
        a.settings.revision !== b.settings.revision)
    );
  });
  readonly canApply = computed(
    () =>
      this.fresh() &&
      this.dirty() &&
      !this.saving() &&
      !this.conflict() &&
      !this.state()?.service &&
      !this.state()?.persistenceFault,
  );
  readonly channels = computed(() =>
    Array.from({ length: 4 }, (_, channel) => {
      const state = this.state(),
        soil = state?.soil.find((s) => s.channel === channel);
      const assigned =
        this.device().assignments?.some((a) => a.channel === channel) ??
        state?.settings.enabled?.[channel] ??
        true;
      const enabled = assigned && state?.settings.enabled?.[channel] !== false;
      const percent =
        enabled && this.fresh() && soil?.valid && soil.calibrated && Number.isFinite(soil.percent)
          ? soil.percent
          : null;
      return {
        channel,
        name:
          this.device().assignments?.find((a) => a.channel === channel)?.plantName ??
          state?.settings.names[channel] ??
          `Planta ${channel + 1}`,
        percent,
        status: !assigned
          ? 'Sin asignar · elegí una planta en Configuración'
          : !enabled
            ? 'Asignación pendiente de confirmación del equipo'
            : !this.fresh()
              ? 'Esperando datos nuevos'
              : !soil?.calibrated
                ? 'Actualizar firmware para usar valores predeterminados'
                : percent === null
                  ? 'Revisar sensor'
                  : 'Lectura válida',
      };
    }),
  );
  draft: DeviceSettings = {
    epoch: 0,
    revision: 0,
    ledBrightness: 20,
    logoBrightness: 20,
    screenBrightness: 70,
    logoColor: 0x00bca8,
    logoEffect: 1,
    buzzer: true,
    dimSec: 60,
    names: [],
  };

  constructor() {
    effect(() => {
      const state = this.state();
      const id = this.device().id;
      untracked(() => {
        if (id !== this.initializedId) {
          this.initializedId = id;
          this.dirty.set(false);
          this.saving.set(false);
          this.error.set(null);
          this.message.set(null);
        }
        if (state && !this.dirty() && !this.saving()) this.load(state);
      });
    });
  }
  private load(state: DeviceState): void {
    this.base.set(state);
    this.draft = { ...state.settings, names: [...state.settings.names] };
  }
  reload(): void {
    const state = this.state();
    if (state) this.load(state);
    this.dirty.set(false);
    this.error.set(null);
    this.message.set(null);
  }
  changed(): void {
    this.dirty.set(true);
    this.message.set(null);
    this.error.set(null);
  }
  color(): string {
    return '#' + this.draft.logoColor.toString(16).padStart(6, '0');
  }
  setColor(value: string): void {
    this.draft.logoColor = parseInt(value.slice(1), 16);
    this.changed();
  }
  apply(): void {
    const base = this.base();
    if (!base || !this.canApply()) return;
    const patch: DeviceSettingsPatch = {};
    for (const key of editable) {
      const value = this.draft[key];
      if (typeof value === 'number' && !Number.isInteger(value)) {
        this.error.set('Ingresá valores enteros válidos.');
        return;
      }
      if (value !== base.settings[key]) Object.assign(patch, { [key]: value });
    }
    if (!Object.keys(patch).length) {
      this.reload();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.message.set(null);
    const deviceId = this.device().id;
    this.api
      .setSettings(deviceId, {
        bootId: base.bootId,
        epoch: base.settings.epoch,
        expectedRevision: base.settings.revision,
        patch,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (this.device().id !== deviceId) return;
          this.saving.set(false);
          this.dirty.set(false);
          this.message.set(
            'El equipo confirmó los ajustes. Se mostrarán al recibir su estado actualizado.',
          );
          this.refresh.emit();
        },
        error: (error) => {
          if (this.device().id !== deviceId) return;
          this.saving.set(false);
          this.error.set(deviceError(error));
          this.refresh.emit();
        },
      });
  }
}
