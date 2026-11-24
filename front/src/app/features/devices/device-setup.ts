import { DEVICE_BASE_PATH } from './device-navigation';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  OnDestroy,
  signal,
  untracked,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageModule } from '@openng/optimus-ui/message';
import { TooltipModule } from '@openng/optimus-ui/tooltip';
import type { IScannerControls } from '@zxing/browser';
import { Subscription } from 'rxjs';
import { DeviceApiService, deviceError } from './services/device-api.service';
import { DeviceStore } from './services/device.store';
import { PlantCatalogApiService } from '../plants/services/plant-catalog-api.service';
import { PlantCatalogItem } from '../plants/models/plant.model';
import { LocationContextStore } from '../locations/services/location-context.store';
import { normalizeDeviceId, PROTOTYPE_DEVICE_ID } from './models/device.model';

@Component({
  selector: 'app-device-setup',
  imports: [FormsModule, RouterLink, MessageModule, TooltipModule],
  templateUrl: './device-setup.html',
  styleUrl: './device-setup.css',
})
export class DeviceSetup implements OnDestroy {
  readonly basePath = inject(DEVICE_BASE_PATH);
  readonly store = inject(DeviceStore);
  private readonly api = inject(DeviceApiService);
  private readonly plantApi = inject(PlantCatalogApiService);
  private readonly context = inject(LocationContextStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  readonly step = signal(1);
  readonly checking = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly messageSeverity = signal<'warn' | 'error'>('error');
  readonly registeredDeviceHelp =
    'entrá a Mis dispositivos para cambiar la planta desde su configuración, o dalo de baja antes de volver a registrarlo.';
  readonly help = signal<'code' | 'wifi' | null>(null);
  readonly scannerOpen = signal(false);
  readonly scannerMessage = signal('Preparando la cámara…');
  readonly scannerFailed = signal(false);
  readonly plants = signal<PlantCatalogItem[]>([]);
  readonly occupiedPlantIds = computed(
    () =>
      new Set(
        this.store
          .devices()
          .filter((device) => device.status !== 'retired')
          .flatMap(
            (device) =>
              device.assignments?.map((a) => a.plantId) ?? (device.plantId ? [device.plantId] : []),
          ),
      ),
  );
  readonly loadingPlants = signal(false);
  readonly plantsError = signal<string | null>(null);
  readonly prototypeId = PROTOTYPE_DEVICE_ID;
  readonly canFinish = computed(() => !this.saving() && !this.loadingPlants());
  @ViewChild('scannerVideo') private scannerVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('modal') private modal?: ElementRef<HTMLElement>;
  private stream?: MediaStream;
  private scanner?: IScannerControls;
  private cameraGeneration = 0;
  private destroyed = false;
  private focusReturn?: HTMLElement;
  private plantsRequest?: Subscription;
  code = '';
  name = '';
  locationId = '';
  plantId = '';

  constructor() {
    effect(() => {
      const locations = this.store.locations();
      untracked(() => {
        if (!this.locationId && locations.length) {
          const location =
            locations.find((l) => l.id === this.context.activeLocationId()) ??
            locations.find((l) => l.isDefault) ??
            locations[0];
          this.changeLocation(location.id);
        }
      });
    });
  }
  changeLocation(id: string): void {
    this.locationId = id;
    this.plantId = '';
    this.plants.set([]);
    this.plantsError.set(null);
    this.plantsRequest?.unsubscribe();
    if (!id) {
      this.loadingPlants.set(false);
      return;
    }
    this.loadingPlants.set(true);
    this.plantsRequest = this.plantApi
      .getPlants(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (plants) => {
          this.plants.set(plants);
          this.loadingPlants.set(false);
        },
        error: () => {
          this.loadingPlants.set(false);
          this.plantsError.set(
            'No pudimos cargar las plantas de este domicilio. Podés agregarlas después.',
          );
        },
      });
  }
  next(): void {
    this.error.set(null);
    this.messageSeverity.set('error');
    if (this.step() === 2) {
      this.step.set(3);
      return;
    }
    if (this.checking()) return;
    if (!this.code.trim()) {
      this.error.set('Ingresá el ID de la etiqueta o escaneá su QR.');
      return;
    }
    const normalized = normalizeDeviceId(this.code);
    if (!normalized) {
      this.error.set('Ingresá un ID con formato esp32-botania-XX, del 01 al 99.');
      return;
    }
    this.code = normalized;
    this.checking.set(true);
    this.api
      .lookup(this.code)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.code = result.externalId;
          this.checking.set(false);
          if (result.alreadyRegistered) {
            this.messageSeverity.set('warn');
            this.error.set('Este dispositivo ya esta registrado');
            return;
          }
          this.step.set(2);
        },
        error: (error) => {
          this.checking.set(false);
          this.messageSeverity.set('error');
          this.error.set(deviceError(error));
        },
      });
  }
  back(): void {
    this.error.set(null);
    this.step.update((s) => Math.max(1, s - 1));
  }
  finish(): void {
    this.messageSeverity.set('error');
    if (!this.canFinish()) return;
    if (this.plantId && this.occupiedPlantIds().has(this.plantId)) {
      this.error.set(
        'Esta planta ya tiene un dispositivo asociado. Elegí otra planta o dejalo sin asignar.',
      );
      return;
    }
    if (!this.name.trim()) {
      this.error.set('Elegí un nombre para tu dispositivo.');
      return;
    }
    if (!this.locationId) {
      this.error.set('Elegí un domicilio antes de continuar.');
      return;
    }
    this.error.set(null);
    this.saving.set(true);
    this.api
      .register({
        externalId: this.code.trim(),
        name: this.name.trim(),
        locationId: this.locationId,
        locationAreaId:
          this.plants().find((plant) => plant.id === this.plantId)?.locationAreaId ?? null,
        plantId: this.plantId || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (device) => {
          this.store.upsert(device);
          this.saving.set(false);
          void this.router.navigate([this.basePath, device.id]);
        },
        error: (error) => {
          this.saving.set(false);
          this.error.set(deviceError(error));
        },
      });
  }
  openHelp(kind: 'code' | 'wifi'): void {
    this.rememberFocus();
    this.help.set(kind);
    this.focusDialog();
  }
  closeHelp(): void {
    this.help.set(null);
    this.restoreFocus();
  }
  openScanner(): void {
    this.rememberFocus();
    this.help.set(null);
    this.scannerFailed.set(false);
    this.scannerMessage.set('Preparando la cámara…');
    this.scannerOpen.set(true);
    const generation = ++this.cameraGeneration;
    afterNextRender(
      () => {
        this.modal?.nativeElement.querySelector<HTMLButtonElement>('button')?.focus();
        void this.startCamera(generation);
      },
      { injector: this.injector },
    );
  }
  closeScanner(): void {
    ++this.cameraGeneration;
    this.scanner?.stop();
    this.scanner = undefined;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
    this.scannerOpen.set(false);
    this.restoreFocus();
  }
  private async startCamera(generation: number): Promise<void> {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('camera-unavailable');
      const { BrowserQRCodeReader } = await import('@zxing/browser');
      if (generation !== this.cameraGeneration || this.destroyed) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (generation !== this.cameraGeneration || this.destroyed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      const video = this.scannerVideo?.nativeElement;
      if (!video) {
        this.closeScanner();
        return;
      }
      this.scannerMessage.set('Apuntá al QR de la etiqueta.');
      const controls = await new BrowserQRCodeReader().decodeFromStream(
        stream,
        video,
        (result, _error, scanner) => {
          if (!result || generation !== this.cameraGeneration || !this.scannerOpen()) return;
          const value = normalizeDeviceId(result.getText());
          if (!value) {
            this.scannerMessage.set(
              'El QR debe contener un ID con formato esp32-botania-XX, del 01 al 99. También podés escribirlo manualmente.',
            );
            return;
          }
          this.code = value;
          scanner.stop();
          this.closeScanner();
        },
      );
      if (generation !== this.cameraGeneration || this.destroyed) controls.stop();
      else this.scanner = controls;
    } catch (error) {
      if (generation !== this.cameraGeneration || this.destroyed) return;
      this.stream?.getTracks().forEach((t) => t.stop());
      this.stream = undefined;
      this.scannerFailed.set(true);
      this.scannerMessage.set(
        error instanceof DOMException && error.name === 'NotAllowedError'
          ? 'Habilitá el permiso de cámara o ingresá el ID manualmente.'
          : 'No pudimos abrir la cámara. Usá HTTPS o localhost, o ingresá el ID manualmente.',
      );
    }
  }
  private rememberFocus(): void {
    this.focusReturn =
      document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
  }
  private restoreFocus(): void {
    if (!this.destroyed) this.focusReturn?.focus();
  }
  private focusDialog(): void {
    afterNextRender(
      () => this.modal?.nativeElement.querySelector<HTMLButtonElement>('button')?.focus(),
      { injector: this.injector },
    );
  }
  dialogKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.scannerOpen() ? this.closeScanner() : this.closeHelp();
    }
    if (event.key !== 'Tab') return;
    const buttons = this.modal?.nativeElement.querySelectorAll<HTMLElement>(
      'button:not(:disabled), a[href], input, select',
    );
    if (!buttons?.length) return;
    const first = buttons[0],
      last = buttons[buttons.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  ngOnDestroy(): void {
    this.destroyed = true;
    this.closeScanner();
    this.plantsRequest?.unsubscribe();
  }
}
