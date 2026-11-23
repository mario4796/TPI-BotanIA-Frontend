import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LocationContextStore } from '../../../locations/services/location-context.store';
import { TravelModeStore } from '../../services/travel-mode.store';

@Component({
  selector: 'app-travel-mode-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './travel-mode-modal.html',
  styleUrl: './travel-mode-modal.css',
})
export class TravelModeModal {
  readonly store = inject(TravelModeStore);
  readonly locationContext = inject(LocationContextStore);

  readonly selectedPresetDays = signal<number | 'custom'>(7);
  readonly customDays = signal<number>(7);
  readonly copied = signal(false);
  readonly confirmingCancel = signal(false);

  readonly effectiveDays = computed(() => {
    const preset = this.selectedPresetDays();
    if (preset === 'custom') {
      const val = Number(this.customDays());
      return isNaN(val) || val <= 0 ? 1 : Math.min(365, Math.floor(val));
    }
    return preset;
  });

  readonly estimatedEndDate = computed(() => {
    const days = this.effectiveDays();
    const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    return new Intl.DateTimeFormat('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  });

  readonly activeLocationName = computed(() => {
    return this.locationContext.activeLocation()?.name || 'este domicilio';
  });

  setPreset(days: number | 'custom'): void {
    this.selectedPresetDays.set(days);
    if (days !== 'custom') {
      this.customDays.set(days);
    }
  }

  async startTravelMode(): Promise<void> {
    const locationId = this.locationContext.activeLocationId();
    if (!locationId) return;

    try {
      await this.store.start(locationId, this.effectiveDays());
    } catch {
      // Error handled by store signal
    }
  }

  async copyShareLink(): Promise<void> {
    const url = this.store.fullShareUrl();
    if (!url) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      this.copied.set(false);
    }
  }

  shareViaWhatsApp(): void {
    const url = this.store.fullShareUrl();
    if (!url) return;

    const locationName = this.activeLocationName();
    const message = `¡Hola! Te comparto el acceso al cuidado de mis plantas en BotanIA (${locationName}) mientras estoy de viaje:\n\n${url}\n\nPodés ver el estado de cada planta y registrar tus riegos con un toque, sin necesidad de registrarte. ¡Muchas gracias!`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  askConfirmCancel(): void {
    this.confirmingCancel.set(true);
  }

  abortCancel(): void {
    this.confirmingCancel.set(false);
  }

  async confirmCancel(): Promise<void> {
    try {
      await this.store.cancel();
      this.confirmingCancel.set(false);
    } catch {
      // Error handled by store
    }
  }

  close(): void {
    this.confirmingCancel.set(false);
    this.store.closeModal();
  }
}
