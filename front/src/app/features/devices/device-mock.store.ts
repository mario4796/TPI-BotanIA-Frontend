import { Injectable, signal } from '@angular/core';

export type DeviceStatus = 'online' | 'offline' | 'setup';
export type IrrigationMode = 'automatic' | 'manual';

export interface DeviceMock {
  id: string;
  name: string;
  plant: string | null;
  location: string;
  image: string;
  status: DeviceStatus;
  irrigationMode: IrrigationMode;
  soilMoisture: number | null;
  luminosity: number | null;
  temperature: number | null;
  reservoir: number | null;
  lastSeen: string;
  wifiQuality: 'Buena' | 'Regular' | 'Sin conexión';
  firmware: string;
  automaticThreshold: number;
}

const INITIAL_DEVICES: DeviceMock[] = [
  {
    id: 'BT-A7C2',
    name: 'Tomates del balcón',
    plant: 'Tomates cherry',
    location: 'Balcón',
    image:
      'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&q=80&w=600&h=400',
    status: 'online',
    irrigationMode: 'automatic',
    soilMoisture: 58,
    luminosity: 80,
    temperature: 24.2,
    reservoir: 72,
    lastSeen: 'Ahora',
    wifiQuality: 'Buena',
    firmware: '1.0.0-demo',
    automaticThreshold: 35,
  },
  {
    id: 'BT-K3M8',
    name: 'Monstera del living',
    plant: 'Monstera deliciosa',
    location: 'Living',
    image:
      'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&q=80&w=600&h=400',
    status: 'offline',
    irrigationMode: 'manual',
    soilMoisture: 42,
    luminosity: 45,
    temperature: 22.8,
    reservoir: 48,
    lastSeen: 'Ayer, 18:42',
    wifiQuality: 'Sin conexión',
    firmware: '1.0.0-demo',
    automaticThreshold: 30,
  },
  {
    id: 'BT-P9R4',
    name: 'Aromáticas de la cocina',
    plant: 'Albahaca dulce',
    location: 'Cocina',
    image: '/plants/Albahaca%20Dulce.jpg',
    status: 'online',
    irrigationMode: 'automatic',
    soilMoisture: 28,
    luminosity: 67,
    temperature: 23.6,
    reservoir: 81,
    lastSeen: 'Hace 2 min',
    wifiQuality: 'Buena',
    firmware: '1.0.0-demo',
    automaticThreshold: 35,
  },
];

@Injectable({ providedIn: 'root' })
export class DeviceMockStore {
  readonly devices = signal<DeviceMock[]>(INITIAL_DEVICES);

  find(id: string): DeviceMock | undefined {
    return this.devices().find((device) => device.id === id);
  }

  add(device: DeviceMock): void {
    this.devices.update((devices) => [...devices, device]);
  }

  update(id: string, changes: Partial<DeviceMock>): void {
    this.devices.update((devices) =>
      devices.map((device) => (device.id === id ? { ...device, ...changes } : device)),
    );
  }
}
