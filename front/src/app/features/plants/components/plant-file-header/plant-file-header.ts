import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantFile, TimelineStatus } from '../../models/plant.model';

export type { PlantFile };

@Component({
  selector: 'app-plant-file-header',
  imports: [RouterLink],
  templateUrl: './plant-file-header.html',
  styleUrl: './plant-file-header.css',
})
export class PlantFileHeader {
  readonly plant = input.required<PlantFile>();
  readonly status = input<TimelineStatus | null>(null);
  readonly statusLabel = computed(() => {
    switch (this.status()) {
      case 'critical':
        return 'Crítico';
      case 'attention':
        return 'Atención';
      case 'healthy':
        return 'Saludable';
      default:
        return 'Sin registros';
    }
  });
}
