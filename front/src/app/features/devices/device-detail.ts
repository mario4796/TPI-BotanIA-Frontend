import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { DeviceMockStore } from './device-mock.store';

@Component({
  selector: 'app-device-detail',
  imports: [FormsModule, RouterLink, Dialog, InputText, ProgressBar, ToggleSwitch],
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
  readonly locateDialogOpen = signal(false);
  readonly locating = signal(false);
  readonly locateActive = signal(false);
  readonly locateSeconds = signal(15);
  readonly locateDone = signal(false);
  readonly statusLightEnabled = signal(true);
  readonly speakerEnabled = signal(true);
  readonly statusLightConfirmOpen = signal(false);
  readonly manualModeConfirmOpen = signal(false);
  private locateStartTimer?: number;
  private locateCountdownTimer?: number;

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
    if (value === 'manual' && this.device()?.irrigationMode !== 'manual') {
      this.manualModeConfirmOpen.set(true);
      return;
    }
    this.store.update(this.id, { irrigationMode: value });
  }

  confirmManualMode(): void {
    this.store.update(this.id, { irrigationMode: 'manual' });
    this.manualModeConfirmOpen.set(false);
  }

  requestStatusLight(value: boolean): void {
    this.statusLightEnabled.set(value);
    if (!value) this.statusLightConfirmOpen.set(true);
  }

  confirmDisableStatusLight(): void {
    this.statusLightEnabled.set(false);
    this.statusLightConfirmOpen.set(false);
  }

  cancelStatusLightDisable(): void {
    this.statusLightEnabled.set(true);
    this.statusLightConfirmOpen.set(false);
  }

  onStatusLightDialogVisible(value: boolean): void {
    if (value) {
      this.statusLightConfirmOpen.set(true);
    } else if (this.statusLightConfirmOpen()) {
      this.cancelStatusLightDisable();
    }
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

  locateDevice(): void {
    if (this.device()?.status !== 'online' || this.locating() || this.locateActive()) return;
    this.clearLocateTimers();
    this.locating.set(true);
    this.locateActive.set(false);
    this.locateSeconds.set(15);
    this.locateDone.set(false);
    this.locateStartTimer = window.setTimeout(() => {
      this.locating.set(false);
      this.locateActive.set(true);
      this.locateCountdownTimer = window.setInterval(() => {
        const remaining = this.locateSeconds() - 1;
        this.locateSeconds.set(remaining);
        if (remaining <= 0) {
          this.clearLocateTimers();
          this.locateActive.set(false);
          this.locateDone.set(true);
        }
      }, 1000);
    }, 650);
  }

  closeLocateDialog(): void {
    this.clearLocateTimers();
    this.locateDialogOpen.set(false);
    this.locating.set(false);
    this.locateActive.set(false);
    this.locateSeconds.set(15);
    this.locateDone.set(false);
  }

  private clearLocateTimers(): void {
    window.clearTimeout(this.locateStartTimer);
    window.clearInterval(this.locateCountdownTimer);
  }
}
