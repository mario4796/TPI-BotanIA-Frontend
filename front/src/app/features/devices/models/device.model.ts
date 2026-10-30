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
  status: DeviceStatus;
  lastSeenAt: string | null;
  rssi: number | null;
  sensors: DeviceSensor[];
  ledBrightness?: number | null;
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
  kind: 'registered' | 'updated' | 'assignment' | 'retired' | 'telemetry' | 'status';
  at: string;
  device: DeviceDto | null;
}
export const PROTOTYPE_DEVICE_ID = 'esp32-botania-01';

export function normalizeDeviceId(value: string): string | null {
  const normalized = value.trim().toLowerCase();
  return /^esp32-botania-(?!00)[0-9]{2}$/.test(normalized) ? normalized : null;
}
export const SOIL_DRY_THRESHOLD = 30;

export function sensorValue(device: DeviceDto, key: string): number | null {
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
  return device.sensors
    .filter(
      (s) =>
        s.enabled &&
        (!s.available || s.quality !== 'valid' || s.value === null || !Number.isFinite(s.value)),
    )
    .map((s) => names[s.sensorKey] ?? s.sensorKey);
}
