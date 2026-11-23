import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { LocationContextStore } from '../../../locations/services/location-context.store';
import { TravelModeStore } from '../../services/travel-mode.store';

@Component({
  selector: 'app-travel-mode-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './travel-mode-button.html',
  styleUrl: './travel-mode-button.css',
})
export class TravelModeButton {
  readonly store = inject(TravelModeStore);
  readonly locationContext = inject(LocationContextStore);

  openModal(): void {
    this.store.openModal();
  }
}
