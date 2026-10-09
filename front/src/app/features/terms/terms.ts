import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Location } from '@angular/common';

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './terms.html',
  styleUrl: './terms.css',
})
export class Terms {
    constructor(private location: Location) {}

  goBack(): void {
    this.location.back();
  }
  readonly lastUpdated = 'Octubre de 2026';
}