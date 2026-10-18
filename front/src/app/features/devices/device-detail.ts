import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DeviceMockStore } from './device-mock.store';

@Component({
  selector: 'app-device-detail',
  imports: [FormsModule, RouterLink],
  templateUrl: './device-detail.html',
  styleUrl: './device-detail.css',
})
export class DeviceDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(DeviceMockStore);
  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly device = computed(() => this.store.find(this.id));
  readonly activeTab = signal<'overview' | 'history' | 'settings'>('overview');
  readonly wateringState = signal<'idle' | 'sending' | 'running' | 'done'>('idle');
  readonly saved = signal(false);
  readonly wifiGuideOpen = signal(false);

  water(): void {
    if (this.device()?.status !== 'online' || this.wateringState() !== 'idle') return;
    this.wateringState.set('sending');
    window.setTimeout(() => this.wateringState.set('running'), 700);
    window.setTimeout(() => {
      this.wateringState.set('done');
      this.store.update(this.id, { soilMoisture: 68 });
    }, 1900);
    window.setTimeout(() => this.wateringState.set('idle'), 3600);
  }

  setMode(value: 'automatic' | 'manual'): void {
    this.store.update(this.id, { irrigationMode: value });
  }

  updateField(
    field: 'name' | 'plant' | 'location' | 'automaticThreshold',
    value: string | number,
  ): void {
    this.store.update(this.id, { [field]: value });
  }
  save(): void {
    this.saved.set(true);
    window.setTimeout(() => this.saved.set(false), 1800);
  }
}
