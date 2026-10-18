import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DeviceMockStore } from './device-mock.store';

@Component({
  selector: 'app-device-setup',
  imports: [FormsModule, RouterLink],
  templateUrl: './device-setup.html',
  styleUrl: './device-setup.css',
})
export class DeviceSetup {
  private readonly store = inject(DeviceMockStore);
  private readonly router = inject(Router);
  readonly step = signal(1);
  readonly checking = signal(false);
  readonly helpOpen = signal(false);
  readonly helpKind = signal<'process' | 'code'>('process');
  code = 'M4PL-82QX';
  name = 'Sensor de la cocina';
  plant = 'Albahaca dulce';
  location = 'Cocina';

  openHelp(kind: 'process' | 'code'): void {
    this.helpKind.set(kind);
    this.helpOpen.set(true);
  }

  next(): void {
    if (this.step() === 3) {
      this.checking.set(true);
      window.setTimeout(() => {
        this.checking.set(false);
        this.step.set(4);
      }, 1200);
      return;
    }
    this.step.update((value) => Math.min(value + 1, 4));
  }

  back(): void {
    this.step.update((value) => Math.max(value - 1, 1));
  }

  finish(): void {
    const id = 'BT-M4PL';
    this.store.add({
      id,
      name: this.name,
      plant: this.plant,
      location: this.location,
      image: '/plants/Albahaca%20Dulce.jpg',
      status: 'online',
      irrigationMode: 'manual',
      soilMoisture: 64,
      luminosity: 67,
      temperature: 23.6,
      reservoir: 90,
      lastSeen: 'Ahora',
      wifiQuality: 'Buena',
      firmware: '1.0.0-demo',
      automaticThreshold: 35,
    });
    void this.router.navigate(['/dispositivos', id]);
  }
}
