import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-select-type',
  imports: [RouterLink],
  templateUrl: './select-type.html',
  styleUrl: './select-type.css',
})
export class SelectType {
  constructor(private readonly router: Router) {}

  onSelectSeed(): void {
    // Redirige al flujo de semilla
    this.router.navigate(['/plantas/crear'], { queryParams: { tipo: 'semilla' } });
  }

  onSelectPlant(): void {
    // Redirige a la pantalla de método de planta (IA o Manual)
    this.router.navigate(['/plantas/metodo']);
  }
}
