import { DeviceDto } from './device.model';

export function fixtureDevice(changes: Partial<DeviceDto> = {}): DeviceDto {
  return {
    id: 'device-1',
    externalId: 'esp32-botania-01',
    name: 'Maceta',
    model: null,
    firmwareVersion: null,
    locationId: 'location-1',
    locationAreaId: null,
    plantId: null,
    status: 'online',
    lastSeenAt: new Date().toISOString(),
    rssi: -60,
    sensors: [
      {
        id: 'soil',
        sensorKey: 'soil_moisture',
        measurementType: 'soil_moisture',
        unit: '%',
        enabled: true,
        value: 0,
        observedAt: new Date().toISOString(),
        quality: 'valid',
        available: true,
      },
    ],
    ...changes,
  };
}
