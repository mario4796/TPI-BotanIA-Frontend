import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantSheetData } from '../../models/plant.model';

export type PlantaFicha = PlantSheetData;
export type { PlantSheetData };

@Component({
  selector: 'app-plant-sheet',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './plant-sheet.html',
  styleUrl: './plant-sheet.css',
})
export class PlantSheet {
  readonly plantaActual = input.required<PlantSheetData>();

  getColorStatusDot(): string {
    switch (this.plantaActual().diagnostico.colorTema) {
      case 'lime':
        return 'healthy';
      case 'amber':
        return 'amber';
      case 'alert':
        return 'alert';
      default:
        return 'white';
    }
  }
}

export { PlantSheet as FichaPlanta };
