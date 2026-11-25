import { DeviceHelpTip } from './device-help-tip';
import { DEVICE_BASE_PATH } from './device-navigation';
import { DatePipe, DecimalPipe, DOCUMENT } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UIChart } from '@openng/optimus-ui/chart';
import type { ChartData, ChartOptions } from 'chart.js';
import { Dialog } from '@openng/optimus-ui/dialog';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { TableModule } from '@openng/optimus-ui/table';
import { debounceTime, filter, map, merge, Subscription, switchMap } from 'rxjs';
import { DeviceApiService, deviceError } from './services/device-api.service';
import { DeviceStore } from './services/device.store';
import { DeviceReading, sensorValue, statusLabel } from './models/device.model';
import { historySeries } from './models/device-history';
import { PlantCatalogApiService } from '../plants/services/plant-catalog-api.service';
import { PlantCatalogItem } from '../plants/models/plant.model';
import { DeviceMonitor } from './device-monitor';
import { DeviceWatering } from './device-watering';

@Component({
  selector: 'app-device-detail',
  imports: [
    FormsModule,
    RouterLink,
    DatePipe,
    DecimalPipe,
    Dialog,
    ProgressBar,
    TableModule,
    UIChart,
    DeviceMonitor,
    DeviceWatering,
    DeviceHelpTip,
  ],
  templateUrl: './device-detail.html',
  styleUrl: './device-detail.css',
})
export class DeviceDetail {
  readonly sensorCards = [
    { key: 'temperature', unit: '°C', image: '/illustrations/devices/temperature.svg' },
    { key: 'air_humidity', unit: '%', image: '' },
    { key: 'light', unit: '%', image: '/illustrations/devices/light-level.svg' },
  ];
  private readonly document = inject(DOCUMENT);
  private readonly themeRevision = signal(0);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(DeviceApiService);
  private readonly plantApi = inject(PlantCatalogApiService);
  private readonly destroyRef = inject(DestroyRef);
  readonly basePath = inject(DEVICE_BASE_PATH);
  readonly store = inject(DeviceStore);
  readonly occupiedPlantIds = computed(
    () =>
      new Set(
        this.store
          .devices()
          .filter((device) => device.status !== 'retired')
          .flatMap((device) =>
            (
              device.assignments ??
              (device.plantId ? [{ channel: 0, plantId: device.plantId }] : [])
            )
              .filter(
                (assignment) =>
                  device.id !== this.device()?.id || assignment.channel !== this.editChannel(),
              )
              .map((assignment) => assignment.plantId),
          ),
      ),
  );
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
  readonly editChannel = signal(0);
  readonly channels = [0, 1, 2, 3];
  readonly compatiblePlants = computed(() => {
    const current = this.device();
    return this.plantChoices().filter(
      (plant) =>
        current &&
        plant.locationId === current.locationId &&
        (!current.locationAreaId || plant.locationAreaId === current.locationAreaId),
    );
  });
  readonly hasAssignments = computed(
    () => !!(this.device()?.assignments?.length || this.device()?.plantId),
  );
  readonly plantsLoading = signal(false);
  readonly plantsError = signal<string | null>(null);
  readonly history = signal<DeviceReading[]>([]);
  readonly historyFirst = signal(0);
  readonly historyRows = signal(10);
  readonly historyLoading = signal(false);
  readonly historyRefreshing = signal(false);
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
  readonly chartData = computed<ChartData<'line'>>(() => ({
    datasets: this.chart().segments.map((points) => ({
      label: this.sensorName(this.selectedSensor()?.sensorKey ?? ''),
      data: points,
      borderColor: this.chartColors().line,
      backgroundColor: this.chartColors().line,
      borderWidth: 2,
      pointRadius: points.length === 1 ? 3 : 1,
      pointHoverRadius: 4,
      pointHitRadius: 8,
      tension: 0,
      spanGaps: false,
      fill: false,
    })),
  }));
  private readonly chartColors = computed(() => {
    this.themeRevision();
    const style = this.document.defaultView?.getComputedStyle(this.document.documentElement);
    return {
      line: style?.getPropertyValue('--cyan').trim() || '#167487',
      text: style?.getPropertyValue('--text-soft').trim() || '#3d5042',
      grid: style?.getPropertyValue('--line').trim() || '#ccd7cd',
    };
  });
  readonly chartOptions = computed<ChartOptions<'line'>>(() => {
    const colors = this.chartColors();
    const unit = this.selectedSensor()?.unit ?? '%';
    const time = new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      parsing: false,
      interaction: { mode: 'nearest', intersect: false },
      plugins: {
        legend: { display: false },
        decimation: { enabled: true, algorithm: 'min-max', threshold: 500 },
        tooltip: {
          callbacks: {
            title: (items) =>
              items.length && items[0].parsed.x !== null
                ? new Date(items[0].parsed.x).toLocaleString('es-AR')
                : '',
            label: (item) =>
              item.parsed.y === null
                ? 'Sin lectura'
                : item.parsed.y.toLocaleString('es-AR', { maximumFractionDigits: 2 }) + ' ' + unit,
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          grid: { display: false },
          ticks: {
            color: colors.text,
            maxTicksLimit: 6,
            maxRotation: 0,
            callback: (value) => time.format(Number(value)),
          },
        },
        y: {
          min: this.chart().low,
          max: this.chart().high,
          grid: { color: colors.grid },
          ticks: { color: colors.text, maxTicksLimit: 6, callback: (value) => value + ' ' + unit },
        },
      },
    };
  });
  private historyRequest?: Subscription;
  private plantsRequest?: Subscription;
  private historyGeneration = 0;
  private pendingHistoryRefresh = false;
  private initializedId = '';
  private range = { from: '', to: '' };
  editName = '';
  editLocationId = '';
  editPlantId = '';

  constructor() {
    const observer = new MutationObserver(() => this.themeRevision.update((value) => value + 1));
    observer.observe(this.document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    });
    this.destroyRef.onDestroy(() => observer.disconnect());
    merge(
      this.store.realtime.updates.pipe(
        filter((change) => change.deviceId === this.id() && change.kind === 'telemetry'),
      ),
      this.store.realtime.synchronized,
    )
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.activeTab() === 'history') this.loadHistory(false, true);
      });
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
        this.historyRefreshing.set(false);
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
          this.editChannel.set(0);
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
    if (/^soil_moisture_[1-4]$/.test(key)) return `Humedad · Planta ${key.at(-1)}`;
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
    if (value === 'history') this.loadHistory(false, this.history().length > 0);
    if (value === 'settings') this.loadPlants();
  }
  changeLocation(id: string): void {
    this.editLocationId = id;
    this.editPlantId = '';
    this.loadPlants();
  }
  selectChannel(channel: number): void {
    this.editChannel.set(Number(channel));
    const current = this.device();
    this.editPlantId =
      current?.assignments?.find((a) => a.channel === Number(channel))?.plantId ??
      (Number(channel) === 0 ? current?.plantId : null) ??
      '';
    this.actionError.set(null);
    this.saved.set(null);
  }
  assignmentName(channel: number): string {
    return (
      this.device()?.assignments?.find((a) => a.channel === channel)?.plantName ?? 'Sin asignar'
    );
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
    if (this.editLocationId !== current.locationId) {
      this.actionError.set('Guardá primero el domicilio del dispositivo.');
      return;
    }
    if (
      this.editPlantId &&
      !this.compatiblePlants().some((plant) => plant.id === this.editPlantId)
    ) {
      this.actionError.set('Elegí una planta del domicilio y sector del dispositivo.');
      return;
    }
    if (this.editPlantId && this.occupiedPlantIds().has(this.editPlantId)) {
      this.actionError.set('Esta planta ya tiene un dispositivo asociado. Elegí otra planta.');
      return;
    }
    this.saving.set('plant');
    this.saved.set(null);
    this.actionError.set(null);
    this.api
      .assign(current.id, this.editPlantId || null, this.editChannel())
      .pipe(
        switchMap(() => this.api.get(current.id)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (device) => {
          this.store.upsert(device);
          this.saving.set(null);
          this.saved.set(
            this.editPlantId
              ? `Planta asignada al sensor ${this.editChannel() + 1}.`
              : `Posición ${this.editChannel() + 1} liberada.`,
          );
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
          void this.router.navigate([this.basePath]);
        },
        error: (error) => {
          this.saving.set(null);
          this.retireOpen.set(false);
          this.actionError.set(deviceError(error));
        },
      });
  }
  loadHistory(more = false, refresh = false): void {
    if (!this.selectedSensorId()) return;
    if (refresh && (this.historyLoading() || this.historyRefreshing())) {
      this.pendingHistoryRefresh = true;
      return;
    }
    if (!refresh) this.pendingHistoryRefresh = false;
    this.historyRequest?.unsubscribe();
    const generation = ++this.historyGeneration;
    if (!more) {
      const end = new Date();
      this.range = {
        from: new Date(end.getTime() - this.period() * 86400000).toISOString(),
        to: end.toISOString(),
      };
      if (!refresh) {
        this.history.set([]);
        this.historyFirst.set(0);
        this.nextBeforeId.set(null);
      }
    }
    this.historyLoading.set(!refresh);
    this.historyRefreshing.set(refresh);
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
            ...new Map(
              [...previous, ...page.items]
                .filter(
                  (r) =>
                    Date.parse(r.observedAt) >= Date.parse(this.range.from) &&
                    Date.parse(r.observedAt) < Date.parse(this.range.to),
                )
                .map((r) => [r.id, r]),
            ).values(),
          ]);
          if (!refresh || this.history().length === page.items.length)
            this.nextBeforeId.set(page.nextBeforeId);
          this.historyLoading.set(false);
          this.historyRefreshing.set(false);
          if (this.pendingHistoryRefresh) {
            this.pendingHistoryRefresh = false;
            queueMicrotask(() => {
              if (
                !this.destroyRef.destroyed &&
                generation === this.historyGeneration &&
                this.activeTab() === 'history'
              )
                this.loadHistory(false, true);
            });
          }
        },
        error: (error) => {
          if (generation === this.historyGeneration) {
            this.historyLoading.set(false);
            this.historyRefreshing.set(false);
            this.pendingHistoryRefresh = false;
            this.historyError.set(deviceError(error));
          }
        },
      });
  }
}
