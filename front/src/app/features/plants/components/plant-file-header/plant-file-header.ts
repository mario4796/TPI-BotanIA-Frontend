import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantFile } from '../../models/plant.model';

export type { PlantFile };

@Component({
  selector: 'app-plant-file-header',
  imports: [RouterLink],
  templateUrl: './plant-file-header.html',
  styleUrl: './plant-file-header.css',
})
export class PlantFileHeader {
  readonly plant = input.required<PlantFile>();
}
