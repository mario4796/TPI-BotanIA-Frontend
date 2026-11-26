import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, OnDestroy, signal } from '@angular/core';
import { defer, of, Subject } from 'rxjs';
import {
  DeviceDto,
  DeviceReading,
  DeviceSettingsRequest,
  DeviceUpdate,
  DeviceWateringRequest,
  DeviceWateringCommand,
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
              watering: {
                automatic: false,
                armed: assigned,
                configured: assigned,
                pumpPlant: 0,
                soilMin: 30,
                soilMax: 75,
                pulseMs: 2000,
                restMs: 120000,
                tankCalibrated: true,
              },
            },
            soil: demoPlants.map((p, channel) => ({
              channel,
              name: p.name,
              raw: 2000,
              calibrated: true,
              valid: assigned,
              percent: assigned ? [58, 22, 36, 67][channel] : null,
            })),
            tankPercent: 74,
            distanceCm: 9,
            service: false,
            pump: false,
            pumpReason: null,
            persistenceFault: false,
            watering: {
              bootComplete: true,
              hardwareEnabled: true,
              status: 'idle',
              code: 'idle',
              retryAvailable: false,
              retryDurationMs: 0,
              cooldownMs: 0,
            },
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
  private readonly pumpDeadlines = new Map<string, number>();
  private readonly drySamples = new Map<string, number>();
  private readonly autoBlocked = new Set<string>();

  constructor() {
    this.reset();
  }
  reset(): void {
    this.pumpDeadlines.clear();
    this.drySamples.clear();
    this.autoBlocked.clear();
    this.rows.set([0, 1, 2].map(createDevice));
    this.synchronized.next();
  }
  scenario(value: string): void {
    this.pumpDeadlines.delete('demo-device-1');
    this.drySamples.delete('demo-device-1');
    this.autoBlocked.delete('demo-device-1');
    this.rows.update((rows) =>
      rows.map((d, i) => {
        if (i !== 0) return d;
        const next = createDevice(0);
        if (value === 'offline') next.status = 'offline';
        if (value === 'service') next.state!.service = true;
        if (value === 'tank') next.state!.tankPercent = 8;
        if (value === 'retry' || value === 'tank') {
          Object.assign(next.state!.watering!, {
            status: value === 'retry' ? 'interrupted' : 'blocked',
            code: value === 'retry' ? 'soil_invalid' : 'tank_low',
            retryAvailable: true,
            retryDurationMs: 2000,
          });
          this.autoBlocked.add(next.id);
        }
        if (value === 'running') {
          next.state!.pump = true;
          Object.assign(next.state!.watering!, { status: 'running', code: 'started' });
          this.pumpDeadlines.set(next.id, Date.now() + 10000);
        }
        if (value === 'automatic') {
          next.state!.settings.watering!.automatic = true;
          next.state!.soil[0].percent = 22;
          next.sensors[0] = { ...next.sensors[0], value: 22 };
        }
        if (value === 'sensor') {
          next.state!.soil[1].valid = false;
          next.state!.soil[1].percent = null;
          next.sensors[1] = {
            ...next.sensors[1],
            value: null,
            quality: 'invalid',
            available: false,
          };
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
                state: d.state ? { ...this.tickWatering(d), telemetryAt: at } : null,
                sensors: d.sensors.map((s) => ({ ...s, observedAt: at })),
              },
        ),
      );
      for (const device of this.rows())
        this.updates.next({ deviceId: device.id, kind: 'telemetry', at, device });
    }, 1000);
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
  private tickWatering(device: DeviceDto) {
    const state = structuredClone(device.state!);
    const runtime = state.watering!;
    const settings = state.settings.watering!;
    runtime.cooldownMs = Math.max(0, runtime.cooldownMs - 1000);
    const deadline = this.pumpDeadlines.get(device.id);
    if (state.pump && deadline !== undefined && Date.now() >= deadline) {
      state.pump = false;
      state.pumpReason = 'Tiempo de activación completado';
      Object.assign(runtime, {
        status: 'completed',
        code: 'completed',
        cooldownMs: settings.restMs,
      });
      this.pumpDeadlines.delete(device.id);
    }
    const soil = state.soil[settings.pumpPlant];
    const dry = soil?.valid && soil.percent !== null && soil.percent < settings.soilMin;
    const samples = dry ? (this.drySamples.get(device.id) ?? 0) + 1 : 0;
    this.drySamples.set(device.id, samples);
    if (
      settings.automatic &&
      settings.armed &&
      !state.service &&
      !state.pump &&
      !this.autoBlocked.has(device.id) &&
      runtime.cooldownMs === 0 &&
      samples >= 3
    ) {
      if ((state.tankPercent ?? 0) < 15) {
        Object.assign(runtime, {
          status: 'blocked',
          code: 'tank_low',
          retryAvailable: true,
          retryDurationMs: settings.pulseMs,
        });
        this.autoBlocked.add(device.id);
      } else {
        state.pump = true;
        Object.assign(runtime, { status: 'running', code: 'started' });
        this.pumpDeadlines.set(device.id, Date.now() + settings.pulseMs);
      }
    }
    return state;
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
                sensors: d.sensors.map((sensor, ch) =>
                  ch < 4
                    ? {
                        ...sensor,
                        enabled: enabled[ch],
                        available: enabled[ch],
                        value: enabled[ch] ? [58, 22, 36, 67][ch] : null,
                      }
                    : sensor,
                ),
                state: d.state
                  ? {
                      ...d.state,
                      settings: {
                        ...d.state.settings,
                        names,
                        enabled,
                        revision: d.state.settings.revision + 1,
                        watering: {
                          ...d.state.settings.watering!,
                          ...(!enabled[d.state.settings.watering!.pumpPlant]
                            ? { armed: false, automatic: false }
                            : {}),
                        },
                      },
                      soil: d.state.soil.map((soil, ch) => ({
                        ...soil,
                        name: names[ch],
                        valid: enabled[ch],
                        percent: enabled[ch] ? [58, 22, 36, 67][ch] : null,
                      })),
                      ...(!enabled[d.state.settings.watering!.pumpPlant]
                        ? {
                            pump: false,
                            watering: {
                              ...d.state.watering!,
                              status: 'cancelled' as const,
                              code: 'unassigned',
                              retryAvailable: false,
                              retryDurationMs: 0,
                            },
                          }
                        : {}),
                    }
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
  private commandState(id: string, request: DeviceWateringCommand) {
    const device = this.find(id);
    const state = device.state;
    if (
      device.status !== 'online' ||
      !state ||
      state.service ||
      request.bootId !== state.bootId ||
      request.epoch !== state.settings.epoch ||
      request.expectedRevision !== state.settings.revision
    ) {
      this.reject('El equipo demo no puede confirmar la orden. Revisá su estado y sus ajustes.');
    }
    return structuredClone(state!);
  }
  private reject(detail: string): never {
    throw new HttpErrorResponse({ status: 409, error: { detail } });
  }
  private report(id: string, state: NonNullable<DeviceDto['state']>) {
    const at = new Date().toISOString();
    state.telemetryAt = at;
    this.rows.update((rows) =>
      rows.map((d) => (d.id === id ? { ...d, lastSeenAt: at, state } : d)),
    );
    this.updates.next({ deviceId: id, kind: 'telemetry', at, device: this.find(id) });
    return { id, epoch: state.settings.epoch, revision: state.settings.revision };
  }
  configureWatering(id: string, request: DeviceWateringRequest) {
    return defer(() => {
      const state = this.commandState(id, request);
      if (state.pump) this.reject('Detené el riego antes de cambiar su configuración.');
      if (
        ![
          request.pumpPlant,
          request.soilMin,
          request.soilMax,
          request.pulseMs,
          request.restMs,
        ].every(Number.isInteger) ||
        request.pumpPlant < 0 ||
        request.pumpPlant > 3 ||
        request.soilMin < 5 ||
        request.soilMin > 85 ||
        request.soilMax > 100 ||
        request.soilMin + 3 >= request.soilMax ||
        request.pulseMs < 200 ||
        request.pulseMs > 10000 ||
        request.restMs < 60000 ||
        request.restMs > 3600000
      ) {
        this.reject('Revisá los rangos de suelo, duración y pausa.');
      }
      if (
        request.armed &&
        (!state.settings.enabled?.[request.pumpPlant] || !state.settings.watering?.tankCalibrated)
      ) {
        this.reject('Asigná la planta y calibrá el depósito antes de habilitar el riego.');
      }
      const { automatic, armed, pumpPlant, soilMin, soilMax, pulseMs, restMs } = request;
      state.settings.watering = {
        ...state.settings.watering!,
        automatic,
        armed,
        pumpPlant,
        soilMin,
        soilMax,
        pulseMs,
        restMs,
        configured: true,
      };
      state.settings.revision++;
      state.configurationAt = new Date().toISOString();
      this.autoBlocked.delete(id);
      this.drySamples.delete(id);
      Object.assign(state.watering!, {
        retryAvailable: false,
        retryDurationMs: 0,
        status: 'idle',
        code: 'idle',
      });
      return of(this.report(id, state));
    });
  }
  wateringCommand(id: string, action: 'start' | 'stop' | 'retry', request: DeviceWateringCommand) {
    return defer(() => {
      const state = this.commandState(id, request);
      const settings = state.settings.watering!;
      const runtime = state.watering!;
      if (action === 'stop') {
        state.pump = false;
        this.pumpDeadlines.delete(id);
        this.autoBlocked.add(id);
        Object.assign(runtime, {
          status: 'cancelled',
          code: 'cancelled',
          retryAvailable: false,
          retryDurationMs: 0,
          cooldownMs: settings.restMs,
        });
      } else {
        if (state.pump) this.reject('Ya hay un riego activo.');
        if (
          !settings.armed ||
          !settings.configured ||
          !state.settings.enabled?.[settings.pumpPlant]
        )
          this.reject('Habilitá el riego y asigná la planta antes de activarlo.');
        if (action === 'start' && settings.automatic)
          this.reject('Elegí modo manual para iniciar un riego desde la página.');
        if (action === 'retry' && !runtime.retryAvailable)
          this.reject('No hay un riego pendiente para reintentar.');
        if ((state.tankPercent ?? 0) < 15) this.reject('El depósito no tiene suficiente agua.');
        if (!state.soil[settings.pumpPlant]?.valid)
          this.reject('El sensor de suelo no tiene una lectura válida.');
        if (runtime.cooldownMs > 0) this.reject('Esperá la pausa entre riegos.');
        const duration = action === 'retry' ? runtime.retryDurationMs : request.durationMs;
        if (!Number.isInteger(duration) || duration! < 200 || duration! > 10000)
          this.reject('La activación debe durar entre 0,2 y 10 segundos.');
        state.pump = true;
        this.autoBlocked.delete(id);
        this.pumpDeadlines.set(id, Date.now() + duration!);
        Object.assign(runtime, {
          status: 'running',
          code: 'started',
          retryAvailable: false,
          retryDurationMs: 0,
        });
      }
      return of(this.report(id, state));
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
