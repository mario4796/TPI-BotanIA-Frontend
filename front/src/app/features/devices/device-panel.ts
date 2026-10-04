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
      name: 'Mi Sensor Tomates',
      plant: 'Tomates',
      location: 'Balcón',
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
      name: 'Sensor Living',
      plant: 'Monstera',
      location: 'Interior',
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
      name: 'Aromáticas Cocina',
      plant: 'Albahaca',
      location: 'Cocina',
      image: '/plants/Albahaca%20Dulce.jpg',
      connected: true,
      irrigationMode: 'manual',
      soilMoisture: 32,
      luminosity: 65,
      needsWater: true,
    },
    {
      id: '004',
      name: 'Suculenta Ventana',
      plant: 'Echeveria',
      location: 'Dormitorio',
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
      name: 'Helecho Baño',
      plant: 'Helecho',
      location: 'Baño',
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
