import { computed, effect, inject, Injectable, OnDestroy, signal, untracked } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthStore } from '../../auth/services/auth.store';
import { LocationService } from '../../locations/services/location.service';
import { UserLocation } from '../../locations/models/location.model';
import { PlantCatalogApiService } from '../../plants/services/plant-catalog-api.service';
import { PlantCatalogItem } from '../../plants/models/plant.model';
import {
  DeviceDto,
  DeviceUpdate,
  displayStatus,
  sensorValue,
  sensorIssues,
  hasFreshState,
} from '../models/device.model';
import { DeviceApiService, deviceError } from './device-api.service';
import { DeviceRealtimeService } from './device-realtime.service';

@Injectable({ providedIn: 'root' })
export class DeviceStore implements OnDestroy {
  private readonly api = inject(DeviceApiService);
  private readonly auth = inject(AuthStore);
  private readonly locationApi = inject(LocationService);
  private readonly plantApi = inject(PlantCatalogApiService);
  readonly realtime = inject(DeviceRealtimeService);
  readonly devices = signal<DeviceDto[]>([]);
  readonly locations = signal<UserLocation[]>([]);
  readonly plants = signal<PlantCatalogItem[]>([]);
  readonly loading = signal(false);
  readonly hasLoaded = signal(false);
  readonly error = signal<string | null>(null);
  readonly optionsError = signal<string | null>(null);
  readonly detailLoading = signal(false);
  readonly detailError = signal<string | null>(null);
  readonly now = signal(Date.now());
  readonly views = computed(() => this.devices().map((device) => this.present(device)));
  private consumers = 0;
  private owner: string | null = null;
  private generation = 0;
  private requests = new Subscription();
  private live = new Subscription();
  private detailRequest?: Subscription;
  private timer?: ReturnType<typeof setInterval>;
  private revision = 0;
  private changed = new Map<string, number>();

  constructor() {
    effect(() => {
      const user = this.auth.currentUser()?.id ?? null;
      untracked(() => {
        if (user !== this.owner) {
          this.reset();
          this.owner = user;
          if (this.consumers && user) this.activate();
        }
      });
    });
  }
  acquire(): () => void {
    const user = this.auth.currentUser()?.id ?? null;
    if (user !== this.owner) {
      this.reset();
      this.owner = user;
    }
    if (++this.consumers === 1 && user) this.activate();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      if (--this.consumers === 0) this.stop();
    };
  }
  private activate(): void {
    this.refresh();
    this.loadOptions();
    this.live.add(this.realtime.updates.subscribe((change) => this.applyEvent(change)));
    this.live.add(this.realtime.synchronized.subscribe(() => this.refresh()));
    this.realtime.start();
    this.timer = setInterval(() => {
      this.now.set(Date.now());
      // REST de respaldo mientras se recupera la conexion en vivo.
      if (this.realtime.state() !== 'connected') this.refresh();
    }, 30000);
  }
  refresh(): void {
    if (this.loading() || !this.owner) return;
    const generation = this.generation;
    const since = this.revision;
    this.loading.set(true);
    const collected: DeviceDto[] = [];
    const page = (offset: number) => {
      this.requests.add(
        this.api.list(offset).subscribe({
          next: (rows) => {
            if (generation !== this.generation) return;
            collected.push(...rows);
            if (rows.length === 100) {
              page(offset + 100);
              return;
            }
            const current = new Map(this.devices().map((d) => [d.id, d]));
            const merged = new Map(
              collected
                .filter((d) => !((this.changed.get(d.id) ?? 0) > since && !current.has(d.id)))
                .map((d) => [d.id, d]),
            );
            for (const [id, device] of current)
              if ((this.changed.get(id) ?? 0) > since) merged.set(id, device);
            this.devices.set([...merged.values()]);
            this.now.set(Date.now());
            this.hasLoaded.set(true);
            this.loading.set(false);
            this.error.set(null);
          },
          error: (error) => {
            if (generation !== this.generation) return;
            this.loading.set(false);
            this.error.set(deviceError(error));
          },
        }),
      );
    };
    page(0);
  }
  loadOptions(): void {
    const generation = this.generation;
    this.optionsError.set(null);
    this.requests.add(
      this.locationApi.getMine().subscribe({
        next: (rows) => {
          if (generation === this.generation) this.locations.set(rows);
        },
        error: (error) => {
          if (generation === this.generation)
            this.optionsError.set(deviceError(error, 'No pudimos cargar tus domicilios.'));
        },
      }),
    );
    this.requests.add(
      this.plantApi.getPlants().subscribe({
        next: (rows) => {
          if (generation === this.generation) this.plants.set(rows);
        },
        error: () => {
          if (generation === this.generation)
            this.optionsError.set(
              'No pudimos cargar tus plantas. Podés vincular el equipo sin asignarle una.',
            );
        },
      }),
    );
  }
  loadDetail(id: string): void {
    this.detailRequest?.unsubscribe();
    const generation = this.generation;
    const since = this.revision;
    this.detailLoading.set(true);
    this.detailError.set(null);
    this.detailRequest = this.api.get(id).subscribe({
      next: (device) => {
        if (generation !== this.generation) return;
        if ((this.changed.get(id) ?? 0) <= since) this.upsert(device);
        this.detailLoading.set(false);
      },
      error: (error) => {
        if (generation !== this.generation) return;
        this.detailLoading.set(false);
        this.detailError.set(deviceError(error, 'No encontramos este dispositivo en tu cuenta.'));
      },
    });
    this.requests.add(this.detailRequest);
  }
  upsert(device: DeviceDto): void {
    this.changed.set(device.id, ++this.revision);
    this.devices.update((rows) => [...rows.filter((d) => d.id !== device.id), device]);
    this.now.set(Date.now());
  }
  remove(id: string): void {
    this.changed.set(id, ++this.revision);
    this.devices.update((rows) => rows.filter((d) => d.id !== id));
  }
  private applyEvent(change: DeviceUpdate): void {
    if (change.kind === 'retired') this.remove(change.deviceId);
    else if (change.device?.id === change.deviceId) this.upsert(change.device);
  }
  present(device: DeviceDto) {
    const plant = this.plants().find((p) => p.id === device.plantId);
    const location = this.locations().find((l) => l.id === device.locationId);
    return {
      ...device,
      status: displayStatus(device, this.now()),
      plant: device.assignments?.length
        ? device.assignments.map((a) => a.plantName).join(' · ')
        : (plant?.name ?? (device.plantId ? 'Planta asignada' : null)),
      location: location ? `${location.name} · ${location.city}` : 'Domicilio registrado',
      image: plant?.image ?? '/plants/potted-plant.png',
      sensorIssues: sensorIssues(device, this.now()),
      soilMoisture: sensorValue(device, 'soil_moisture'),
      soilChannelsAvailable: hasFreshState(device, this.now())
        ? device.state!.soil.filter(
            (s) => s.valid && s.calibrated && s.percent !== null && Number.isFinite(s.percent),
          ).length
        : 0,
    };
  }
  private stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
    this.live.unsubscribe();
    this.live = new Subscription();
    this.requests.unsubscribe();
    this.requests = new Subscription();
    this.realtime.stop();
    this.loading.set(false);
    this.detailLoading.set(false);
  }
  private reset(): void {
    this.stop();
    ++this.generation;
    this.changed.clear();
    this.revision = 0;
    this.devices.set([]);
    this.hasLoaded.set(false);
    this.locations.set([]);
    this.plants.set([]);
    this.error.set(null);
    this.optionsError.set(null);
    this.detailError.set(null);
  }
  ngOnDestroy(): void {
    this.stop();
  }
}
