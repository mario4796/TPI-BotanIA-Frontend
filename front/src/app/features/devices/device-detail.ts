import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Dialog } from '@openng/optimus-ui/dialog';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { TableModule } from '@openng/optimus-ui/table';
import { map, Subscription, switchMap } from 'rxjs';
import { DeviceApiService, deviceError } from './services/device-api.service';
import { DeviceStore } from './services/device.store';
import { DeviceReading, sensorValue, statusLabel } from './models/device.model';
import { historySeries } from './models/device-history';
import { PlantApiService } from '../plants/services/plant-api.service';
import { PlantCatalogItem } from '../plants/models/plant.model';

@Component({
  selector: 'app-device-detail',
  imports: [FormsModule, RouterLink, DatePipe, DecimalPipe, Dialog, ProgressBar, TableModule],
  templateUrl: './device-detail.html',
  styleUrl: './device-detail.css',
})
export class DeviceDetail {
  readonly sensorCards = [
    { key: 'soil_moisture', unit: '%', image: '/illustrations/devices/soil-moisture.svg' },
    { key: 'temperature', unit: '°C', image: '/illustrations/devices/temperature.svg' },
    { key: 'air_humidity', unit: '%', image: '' },
    { key: 'light', unit: '%', image: '/illustrations/devices/light-level.svg' },
  ];
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(DeviceApiService);
  private readonly plantApi = inject(PlantApiService);
  private readonly destroyRef = inject(DestroyRef);
  readonly store = inject(DeviceStore);
  readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });
  readonly device = computed(() => {
    const dto = this.store.devices().find((d) => d.id === this.id());
    return dto ? this.store.present(dto) : undefined;
  });
  readonly statusLabel = statusLabel;
  readonly activeTab = signal<'overview' | 'history' | 'settings'>('overview');
  readonly saving = signal<'details' | 'plant' | 'retire' | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly saved = signal<string | null>(null);
  readonly wifiGuideOpen = signal(false);
  readonly retireOpen = signal(false);
  readonly plantChoices = signal<PlantCatalogItem[]>([]);
  readonly plantsLoading = signal(false);
  readonly plantsError = signal<string | null>(null);
  readonly history = signal<DeviceReading[]>([]);
  readonly historyFirst = signal(0);
  readonly historyRows = signal(10);
  readonly historyLoading = signal(false);
  readonly historyError = signal<string | null>(null);
  readonly nextBeforeId = signal<number | null>(null);
  readonly selectedSensorId = signal('');
  readonly period = signal(1);
  readonly selectedSensor = computed(() =>
    this.device()?.sensors.find((s) => s.id === this.selectedSensorId()),
  );
  readonly chart = computed(() =>
    historySeries(this.history(), this.selectedSensor()?.unit ?? '%'),
  );
  private historyRequest?: Subscription;
  private plantsRequest?: Subscription;
  private historyGeneration = 0;
  private initializedId = '';
  private range = { from: '', to: '' };
  editName = '';
  editLocationId = '';
  editPlantId = '';

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => {
        this.initializedId = '';
        this.historyRequest?.unsubscribe();
        ++this.historyGeneration;
        this.history.set([]);
        this.historyFirst.set(0);
        this.historyError.set(null);
        this.historyLoading.set(false);
        this.activeTab.set('overview');
        this.saved.set(null);
        this.actionError.set(null);
        this.store.loadDetail(id);
      });
    });
    effect(() => {
      const current = this.device();
      untracked(() => {
        if (current && this.initializedId !== current.id) {
          this.initializedId = current.id;
          this.editName = current.name;
          this.editLocationId = current.locationId;
          this.editPlantId = current.plantId ?? '';
        }
        if (current && !current.sensors.some((sensor) => sensor.id === this.selectedSensorId())) {
          this.selectedSensorId.set(
            current.sensors.find((s) => s.sensorKey === 'soil_moisture')?.id ??
              current.sensors[0]?.id ??
              '',
          );
        }
      });
    });
    this.destroyRef.onDestroy(() => {
      this.historyRequest?.unsubscribe();
      this.plantsRequest?.unsubscribe();
    });
  }
  value(key: string): number | null {
    const device = this.device();
    return device ? sensorValue(device, key) : null;
  }
  observedAt(key: string): string | null {
    return this.device()?.sensors.find((s) => s.sensorKey === key)?.observedAt ?? null;
  }
  sensorName(key: string): string {
    return (
      (
        {
          soil_moisture: 'Humedad del suelo',
          temperature: 'Temperatura',
          air_humidity: 'Humedad ambiente',
          light: 'Luminosidad relativa',
        } as Record<string, string>
      )[key] ?? key
    );
  }
  tab(value: 'overview' | 'history' | 'settings'): void {
    this.activeTab.set(value);
    this.saved.set(null);
    this.actionError.set(null);
    if (value === 'history' && !this.history().length) this.loadHistory();
    if (value === 'settings') this.loadPlants();
  }
  changeLocation(id: string): void {
    this.editLocationId = id;
    this.editPlantId = '';
    this.loadPlants();
  }
  loadPlants(): void {
    this.plantsRequest?.unsubscribe();
    this.plantsLoading.set(true);
    this.plantsError.set(null);
    this.plantChoices.set([]);
    this.plantsRequest = this.plantApi
      .getPlants(this.editLocationId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.plantChoices.set(rows);
          this.plantsLoading.set(false);
        },
        error: () => {
          this.plantsLoading.set(false);
          this.plantsError.set('No pudimos cargar tus plantas. Intentá nuevamente.');
        },
      });
  }
  saveDetails(): void {
    const current = this.device();
    if (!current || this.saving()) return;
    if (!this.editName.trim() || !this.editLocationId) {
      this.actionError.set('Completá el nombre y el domicilio.');
      return;
    }
    this.saving.set('details');
    this.saved.set(null);
    this.actionError.set(null);
    this.api
      .update(current.id, {
        name: this.editName.trim(),
        locationId: this.editLocationId,
        locationAreaId: this.editLocationId === current.locationId ? current.locationAreaId : null,
      })
      .pipe(
        switchMap(() => this.api.get(current.id)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (device) => {
          this.store.upsert(device);
          this.editName = device.name;
          this.saving.set(null);
          this.saved.set('Datos guardados.');
        },
        error: (error) => {
          this.saving.set(null);
          this.store.loadDetail(current.id);
          this.actionError.set(deviceError(error));
        },
      });
  }
  savePlant(): void {
    const current = this.device();
    if (!current || this.saving()) return;
    this.saving.set('plant');
    this.saved.set(null);
    this.actionError.set(null);
    this.api
      .assign(current.id, this.editPlantId || null)
      .pipe(
        switchMap(() => this.api.get(current.id)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (device) => {
          this.store.upsert(device);
          this.saving.set(null);
          this.saved.set(device.plantId ? 'Planta vinculada.' : 'Planta desvinculada.');
        },
        error: (error) => {
          this.saving.set(null);
          this.actionError.set(deviceError(error));
        },
      });
  }
  retire(): void {
    const current = this.device();
    if (!current || this.saving()) return;
    this.saving.set('retire');
    this.actionError.set(null);
    this.api
      .retire(current.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.store.remove(current.id);
          void this.router.navigate(['/dispositivos']);
        },
        error: (error) => {
          this.saving.set(null);
          this.retireOpen.set(false);
          this.actionError.set(deviceError(error));
        },
      });
  }
  loadHistory(more = false): void {
    if (!this.selectedSensorId()) return;
    this.historyRequest?.unsubscribe();
    const generation = ++this.historyGeneration;
    if (!more) {
      const end = new Date();
      this.range = {
        from: new Date(end.getTime() - this.period() * 86400000).toISOString(),
        to: end.toISOString(),
      };
      this.history.set([]);
      this.historyFirst.set(0);
      this.nextBeforeId.set(null);
    }
    this.historyLoading.set(true);
    this.historyError.set(null);
    this.historyRequest = this.api
      .history(
        this.id(),
        this.selectedSensorId(),
        this.range.from,
        this.range.to,
        more ? this.nextBeforeId() : null,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          if (generation !== this.historyGeneration) return;
          this.history.update((previous) => [
            ...new Map([...previous, ...page.items].map((r) => [r.id, r])).values(),
          ]);
          this.nextBeforeId.set(page.nextBeforeId);
          this.historyLoading.set(false);
        },
        error: (error) => {
          if (generation === this.historyGeneration) {
            this.historyLoading.set(false);
            this.historyError.set(deviceError(error));
          }
        },
      });
  }
}
