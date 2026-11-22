import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { LocationContextStore } from '../../../locations/services/location-context.store';
import { TravelModeStore } from '../../services/travel-mode.store';

@Component({
  selector: 'app-travel-mode-banner',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './travel-mode-banner.html',
  styleUrl: './travel-mode-banner.css',
})
export class TravelModeBanner {
  readonly store = inject(TravelModeStore);
  readonly locationContext = inject(LocationContextStore);
  readonly copied = signal(false);

  openModal(): void {
    this.store.openModal();
  }

  async copyLink(): Promise<void> {
    const url = this.store.fullShareUrl();
    if (!url) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.copied.set(false);
    }
  }
}
