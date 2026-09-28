import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface PlantFile {
  name: string;
  scientificName: string;
  photo: string;
  photoAlt: string;
  caseLabel: string;
  location: string;
  backLink: string;
}

@Component({
  selector: 'app-plant-file-header',
  imports: [RouterLink],
  templateUrl: './plant-file-header.html',
  styleUrl: './plant-file-header.css',
})
export class PlantFileHeader {
  readonly plant = input.required<PlantFile>();
}
