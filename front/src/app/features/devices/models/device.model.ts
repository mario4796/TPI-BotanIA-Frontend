export type DeviceStatus = 'provisioning' | 'online' | 'offline' | 'fault' | 'retired';
export interface DeviceSensor {
  id: string;
  sensorKey: string;
  measurementType: string;
  unit: string;
  enabled: boolean;
  value: number | null;
  observedAt: string | null;
  quality: 'valid' | 'suspect' | 'invalid' | null;
  available: boolean;
}
export interface DeviceDto {
  id: string;
  externalId: string;
  name: string;
  model: string | null;
  firmwareVersion: string | null;
  locationId: string;
  locationAreaId: string | null;
  plantId: string | null;
  assignments?: { channel: number; plantId: string; plantName: string }[];
  namesSync?: { pending: boolean; lcdNames: string[]; enabled?: boolean[] } | null;
  status: DeviceStatus;
  lastSeenAt: string | null;
  rssi: number | null;
  sensors: DeviceSensor[];
  state?: DeviceState | null;
}
export interface RegisterDeviceRequest {
  externalId: string;
  name: string;
  locationId: string;
  locationAreaId: string | null;
  plantId: string | null;
}
export interface UpdateDeviceRequest {
  name: string;
  locationId: string;
  locationAreaId: string | null;
}
export interface DeviceLookup {
  externalId: string;
  model: string;
  alreadyRegistered?: boolean;
}
export interface DeviceReading {
  id: number;
  sensorId: string;
  sensorKey: string;
  unit: string;
  observedAt: string;
  receivedAt: string;
  value: number;
  quality: 'valid' | 'suspect' | 'invalid';
}
export interface ReadingPage {
  items: DeviceReading[];
  nextBeforeId: number | null;
}
export interface DeviceUpdate {
  deviceId: string;
  kind:
    'registered' | 'updated' | 'assignment' | 'retired' | 'telemetry' | 'status' | 'configuration';
  at: string;
  device: DeviceDto | null;
}
export const PROTOTYPE_DEVICE_ID = 'esp32-botania-01';

export interface DeviceSettings {
  epoch: number;
  revision: number;
  ledBrightness: number;
  logoBrightness: number;
  screenBrightness: number;
  logoColor: number;
  logoEffect: number;
  buzzer: boolean;
  dimSec: number;
  names: string[];
  enabled?: boolean[] | null;
  watering?: DeviceWateringSettings | null;
}
export interface DeviceState {
  bootId: string;
  settings: DeviceSettings;
  configurationAt: string;
  telemetryAt: string | null;
  soil: {
    channel: number;
    name: string;
    raw: number;
    calibrated: boolean;
    valid: boolean;
    percent: number | null;
  }[];
  tankPercent: number | null;
  distanceCm: number | null;
  service: boolean;
  pump: boolean;
  pumpReason: string | null;
  persistenceFault: boolean;
  watering?: DeviceWateringRuntime | null;
}
export interface DeviceWateringSettings {
  automatic: boolean;
  armed: boolean;
  configured: boolean;
  pumpPlant: number;
  soilMin: number;
  soilMax: number;
  pulseMs: number;
  restMs: number;
  tankCalibrated: boolean;
}
export interface DeviceWateringRuntime {
  bootComplete: boolean;
  hardwareEnabled: boolean;
  status: 'idle' | 'running' | 'blocked' | 'interrupted' | 'completed' | 'cancelled';
  code: string;
  retryAvailable: boolean;
  retryDurationMs: number;
  cooldownMs: number;
}
export interface DeviceWateringRequest {
  bootId: string;
  epoch: number;
  expectedRevision: number;
  automatic: boolean;
  armed: boolean;
  pumpPlant: number;
  soilMin: number;
  soilMax: number;
  pulseMs: number;
  restMs: number;
}
export interface DeviceWateringCommand {
  bootId: string;
  epoch: number;
  expectedRevision: number;
  durationMs?: number;
}
export type DeviceSettingsPatch = Partial<
  Pick<
    DeviceSettings,
    | 'ledBrightness'
    | 'logoBrightness'
    | 'screenBrightness'
    | 'logoColor'
    | 'logoEffect'
    | 'buzzer'
    | 'dimSec'
  >
>;
export interface DeviceSettingsRequest {
  bootId: string;
  epoch: number;
  expectedRevision: number;
  patch: DeviceSettingsPatch;
}
export interface DeviceSettingsResult {
  id: string;
  epoch: number;
  revision: number;
}

export function normalizeDeviceId(value: string): string | null {
  const normalized = value.trim().toLowerCase();
  return /^esp32-botania-(?!00)[0-9]{2}$/.test(normalized) ? normalized : null;
}
export const SOIL_DRY_THRESHOLD = 30;

export function sensorValue(device: DeviceDto, key: string): number | null {
  if (!hasFreshState(device, Date.now())) return null;
  const sensor = device.sensors.find((s) => s.sensorKey === key);
  return sensor?.enabled &&
    sensor.available &&
    sensor.quality === 'valid' &&
    sensor.value !== null &&
    Number.isFinite(sensor.value)
    ? sensor.value
    : null;
}
export function displayStatus(device: DeviceDto, now: number): DeviceStatus {
  if (
    device.status === 'online' &&
    (!device.lastSeenAt ||
      !Number.isFinite(Date.parse(device.lastSeenAt)) ||
      now - Date.parse(device.lastSeenAt) > 105_000)
  )
    return 'offline';
  return device.status;
}
export function statusLabel(status: DeviceStatus): string {
  return {
    provisioning: 'Esperando primera lectura',
    online: 'En línea',
    offline: 'Sin conexión',
    fault: 'Revisar equipo',
    retired: 'Retirado',
  }[status];
}

export function sensorIssues(device: DeviceDto, now: number): string[] {
  if (displayStatus(device, now) !== 'online') return [];
  const names: Record<string, string> = {
    temperature: 'Temperatura',
    air_humidity: 'Humedad ambiente',
    soil_moisture: 'Humedad del suelo',
    light: 'Luminosidad',
  };
  const issues = device.sensors
    .filter(
      (s) =>
        s.enabled &&
        !s.sensorKey.startsWith('soil_moisture') &&
        (!s.available || s.quality !== 'valid' || s.value === null || !Number.isFinite(s.value)),
    )
    .map((s) => names[s.sensorKey] ?? s.sensorKey);
  if (device.state) {
    if (!hasFreshState(device, now)) issues.push('Esperando lecturas de plantas y depósito');
    else {
      for (let channel = 0; channel < 4; channel++) {
        if (
          device.state.settings.enabled?.[channel] === false ||
          (device.assignments !== undefined &&
            !device.assignments.some((a) => a.channel === channel))
        )
          continue;
        const soil = device.state.soil.find((s) => s.channel === channel);
        if (
          !soil?.calibrated ||
          !soil.valid ||
          soil.percent === null ||
          !Number.isFinite(soil.percent)
        )
          issues.push(device.state.settings.names[channel] ?? `Sensor ${channel + 1}`);
      }
      if (device.state.tankPercent === null || !Number.isFinite(device.state.tankPercent))
        issues.push('Depósito');
    }
  }
  return issues;
}

export function hasFreshState(device: DeviceDto, now: number): boolean {
  const at = device.state?.telemetryAt;
  const age = at ? now - Date.parse(at) : NaN;
  return (
    displayStatus(device, now) === 'online' && Number.isFinite(age) && age >= -5000 && age <= 15000
  );
}
