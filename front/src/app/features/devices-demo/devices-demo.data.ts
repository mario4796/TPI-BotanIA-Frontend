import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, OnDestroy, signal } from '@angular/core';
import { defer, of, Subject } from 'rxjs';
import {
  DeviceDto,
  DeviceReading,
  DeviceSettingsRequest,
  DeviceUpdate,
  RegisterDeviceRequest,
  UpdateDeviceRequest,
} from '../devices/models/device.model';
import { PlantCatalogItem } from '../plants/models/plant.model';
import { UserLocation } from '../locations/models/location.model';

export const demoLocation: UserLocation = {
  id: 'demo-home',
  name: 'Casa demo',
  provinceGeorefId: '02',
  province: 'Ciudad de Buenos Aires',
  localityGeorefId: '02000010',
  city: 'Buenos Aires',
  latitude: -34.6,
  longitude: -58.4,
  timeZone: 'America/Argentina/Buenos_Aires',
  isDefault: true,
};
export const demoPlants: PlantCatalogItem[] = ['Monstera', 'Albahaca', 'Suculenta', 'Helecho'].map(
  (name, index) => ({
    id: `demo-plant-${index}`,
    locationId: demoLocation.id,
    locationAreaId: null,
    name,
    scientificName: '',
    location: 'Casa demo',
    status: 'Sin diagnóstico',
    moisture: null,
    nextWatering: 'Revisar sustrato',
    category: 'Otras',
    image: `/plants/plant-${['monstera', 'albahaca', 'suculenta', 'monstera'][index]}.jpg`,
    alt: name,
    lifecycleStage: 'mature',
  }),
);

function createDevice(index: number): DeviceDto {
  const at = new Date().toISOString();
  const assigned = index === 0;
  const assignments = assigned
    ? demoPlants.map((p, channel) => ({ channel, plantId: p.id, plantName: p.name }))
    : [];
  return {
    id: `demo-device-${index + 1}`,
    externalId: `esp32-botania-0${index + 1}`,
    name: ['Jardín interior', 'Balcón sin conexión', 'Equipo nuevo'][index],
    model: 'BotanIA ESP32',
    firmwareVersion: 'Demo',
    locationId: demoLocation.id,
    locationAreaId: null,
    plantId: assignments[0]?.plantId ?? null,
    assignments,
    namesSync: {
      pending: false,
      lcdNames: demoPlants.map((p) => p.name),
      enabled: [assigned, assigned, assigned, assigned],
    },
    status: index === 0 ? 'online' : index === 1 ? 'offline' : 'provisioning',
    lastSeenAt:
      index === 2 ? null : index === 1 ? new Date(Date.now() - 3600000).toISOString() : at,
    rssi: index === 2 ? null : -57,
    state:
      index === 2
        ? null
        : {
            bootId: 'demo-boot',
            configurationAt: at,
            telemetryAt: at,
            settings: {
              epoch: 1,
              revision: 1,
              ledBrightness: 35,
              logoBrightness: 45,
              screenBrightness: 80,
              logoColor: 0x47c7da,
              logoEffect: 1,
              buzzer: true,
              dimSec: 60,
              names: demoPlants.map((p) => p.name),
              enabled: [assigned, assigned, assigned, assigned],
            },
            soil: demoPlants.map((p, channel) => ({
              channel,
              name: p.name,
              raw: 2000,
              calibrated: true,
              valid: true,
              percent: [58, 22, 36, 67][channel],
            })),
            tankPercent: 74,
            distanceCm: 9,
            service: false,
            pump: false,
            pumpReason: null,
            persistenceFault: false,
          },
    sensors: [
      'soil_moisture',
      'soil_moisture_2',
      'soil_moisture_3',
      'soil_moisture_4',
      'temperature',
      'air_humidity',
      'light',
    ].map((key, i) => ({
      id: `demo-${index}-${key}`,
      sensorKey: key,
      measurementType: key,
      unit: key === 'temperature' ? '°C' : '%',
      enabled: i >= 4 || assigned,
      value: index === 2 ? null : [58, 22, 36, 67, 24.5, 62, 71][i],
      observedAt: index === 2 ? null : at,
      quality: index === 2 ? null : 'valid',
      available: index !== 2,
    })),
  };
}

/** Route-scoped simulator: never sends HTTP or hardware commands. */
@Injectable()
export class DevicesDemoData implements OnDestroy {
  readonly rows = signal<DeviceDto[]>([]);
  readonly state = signal('connected');
  readonly updates = new Subject<DeviceUpdate>();
  readonly synchronized = new Subject<void>();
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    this.reset();
  }
  reset(): void {
    this.rows.set([0, 1, 2].map(createDevice));
    this.synchronized.next();
  }
  scenario(value: string): void {
    this.rows.update((rows) =>
      rows.map((d, i) => {
        if (i !== 0) return d;
        const next = createDevice(0);
        if (value === 'offline') next.status = 'offline';
        if (value === 'service') next.state!.service = true;
        if (value === 'tank') next.state!.tankPercent = 8;
        if (value === 'sensor') {
          next.state!.soil[1].valid = false;
          next.sensors[4] = {
            ...next.sensors[4],
            value: null,
            quality: 'invalid',
            available: false,
          };
        }
        return next;
      }),
    );
    this.synchronized.next();
  }
  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      const at = new Date().toISOString();
      this.rows.update((rows) =>
        rows.map((d) =>
          d.status !== 'online'
            ? d
            : {
                ...d,
                lastSeenAt: at,
                state: d.state ? { ...d.state, telemetryAt: at } : null,
                sensors: d.sensors.map((s) => ({ ...s, observedAt: at })),
              },
        ),
      );
      for (const device of this.rows())
        this.updates.next({ deviceId: device.id, kind: 'telemetry', at, device });
    }, 5000);
  }
  stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }
  ngOnDestroy(): void {
    this.stop();
    this.updates.complete();
    this.synchronized.complete();
  }
  list(offset = 0) {
    return of(this.rows().slice(offset, offset + 100));
  }
  private find(id: string): DeviceDto {
    const device = this.rows().find((d) => d.id === id);
    if (!device)
      throw new HttpErrorResponse({
        status: 404,
        error: { detail: 'No encontramos este equipo de demostración.' },
      });
    return device;
  }
  get(id: string) {
    return defer(() => of(this.find(id)));
  }
  lookup(externalId: string) {
    return of({
      externalId,
      model: 'BotanIA ESP32 · Demo',
      alreadyRegistered: this.rows().some((d) => d.externalId === externalId),
    });
  }
  register(request: RegisterDeviceRequest) {
    return defer(() => {
      const device = {
        ...createDevice(2),
        ...request,
        id: `demo-added-${request.externalId}`,
        assignments: [],
      };
      this.rows.update((rows) => [...rows, device]);
      if (request.plantId) this.assign(device.id, request.plantId).subscribe();
      return of(this.find(device.id));
    });
  }
  update(id: string, request: UpdateDeviceRequest) {
    return defer(() => {
      this.find(id);
      this.rows.update((rows) => rows.map((d) => (d.id === id ? { ...d, ...request } : d)));
      return of(undefined);
    });
  }
  assign(id: string, plantId: string | null, channel = 0) {
    return defer(() => {
      const device = this.find(id);
      const assignments = (device.assignments ?? []).filter((a) => a.channel !== channel);
      const plant = demoPlants.find((p) => p.id === plantId);
      if (plant) assignments.push({ channel, plantId: plant.id, plantName: plant.name });
      const names = Array.from(
        { length: 4 },
        (_, ch) => assignments.find((a) => a.channel === ch)?.plantName ?? `Planta ${ch + 1}`,
      );
      const enabled = names.map((_, ch) => assignments.some((a) => a.channel === ch));
      this.rows.update((rows) =>
        rows.map((d) =>
          d.id !== id
            ? d
            : {
                ...d,
                assignments,
                plantId: assignments[0]?.plantId ?? null,
                namesSync: { pending: false, lcdNames: names, enabled },
                state: d.state
                  ? { ...d.state, settings: { ...d.state.settings, names, enabled } }
                  : null,
              },
        ),
      );
      return of(undefined);
    });
  }
  retire(id: string) {
    return defer(() => {
      this.rows.update((rows) => rows.filter((d) => d.id !== id));
      return of(undefined);
    });
  }
  setSettings(id: string, request: DeviceSettingsRequest) {
    return defer(() => {
      const device = this.find(id);
      if (
        device.status !== 'online' ||
        !device.state ||
        device.state.service ||
        request.bootId !== device.state.bootId ||
        request.epoch !== device.state.settings.epoch ||
        request.expectedRevision !== device.state.settings.revision
      ) {
        throw new HttpErrorResponse({
          status: 409,
          error: { detail: 'El equipo demo no puede confirmar estos ajustes. Revisá su estado.' },
        });
      }
      const settings = {
        ...device.state.settings,
        ...request.patch,
        revision: device.state.settings.revision + 1,
      };
      this.rows.update((rows) =>
        rows.map((d) => (d.id === id ? { ...d, state: { ...device.state!, settings } } : d)),
      );
      return of({ id, epoch: settings.epoch, revision: settings.revision });
    });
  }
  history(id: string, sensorId: string, from: string, to: string, beforeId?: number | null) {
    return defer(() => {
      const sensor = this.find(id).sensors.find((s) => s.id === sensorId);
      if (!sensor) return of({ items: [], nextBeforeId: null });
      const start = Date.parse(from),
        end = Date.parse(to);
      const items: DeviceReading[] = Array.from({ length: 96 }, (_, i) => {
        const at = new Date(start + (end - start) * (i / 95)).toISOString();
        return {
          id: i + 1,
          sensorId,
          sensorKey: sensor.sensorKey,
          unit: sensor.unit,
          observedAt: at,
          receivedAt: at,
          quality: 'valid' as const,
          value: Math.round(((sensor.value ?? 45) + Math.sin(i / 8) * 5) * 10) / 10,
        };
      })
        .reverse()
        .filter((r) => beforeId == null || r.id < beforeId);
      return of({ items, nextBeforeId: null });
    });
  }
}
