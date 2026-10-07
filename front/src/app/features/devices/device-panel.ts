import { Component } from '@angular/core';

interface Device {
  id: string;
  name: string;
  plant: string;
  location: string;
  image: string;
  connected: boolean;
  irrigationMode: 'automatic' | 'manual';
  soilMoisture: number | null;
  luminosity: number | null;
  needsWater: boolean;
}

@Component({
  imports: [],
  selector: 'app-device-panel',
  styleUrl: './device-panel.css',
  templateUrl: './device-panel.html',
})
export class DevicePanel {
  readonly devices: Device[] = [
    {
      id: '001',
      name: 'Mi sensor de tomates',
      plant: 'tomates',
      location: 'balcón',
      image:
        'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&q=80&w=200&h=200',
      connected: true,
      irrigationMode: 'automatic',
      soilMoisture: 58,
      luminosity: 80,
      needsWater: false,
    },
    {
      id: '002',
      name: 'Sensor del living',
      plant: 'monstera',
      location: 'interior',
      image:
        'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&q=80&w=200&h=200',
      connected: false,
      irrigationMode: 'automatic',
      soilMoisture: null,
      luminosity: null,
      needsWater: false,
    },
    {
      id: '003',
      name: 'Aromáticas de la cocina',
      plant: 'albahaca',
      location: 'cocina',
      image: '/plants/Albahaca%20Dulce.jpg',
      connected: true,
      irrigationMode: 'manual',
      soilMoisture: 32,
      luminosity: 65,
      needsWater: true,
    },
    {
      id: '004',
      name: 'Suculenta de la ventana',
      plant: 'echeveria',
      location: 'dormitorio',
      image:
        'https://images.unsplash.com/photo-1446071103084-c257b5f70672?auto=format&fit=crop&q=80&w=200&h=200',
      connected: true,
      irrigationMode: 'manual',
      soilMoisture: 15,
      luminosity: 90,
      needsWater: true,
    },
    {
      id: '005',
      name: 'Helecho del baño',
      plant: 'helecho',
      location: 'baño',
      image:
        'https://images.unsplash.com/photo-1453904300235-0f2f60b15b5d?auto=format&fit=crop&q=80&w=200&h=200',
      connected: true,
      irrigationMode: 'automatic',
      soilMoisture: 75,
      luminosity: 35,
      needsWater: false,
    },
  ];
}

export { DevicePanel as PanelDispositivos };
