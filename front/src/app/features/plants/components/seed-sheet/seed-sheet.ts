import { Component, computed, input, output } from '@angular/core';
import { SeedSheetData } from '../../models/plant.model';

export type Semilla = SeedSheetData;
export type { SeedSheetData };

@Component({
  selector: 'app-seed-sheet',
  standalone: true,
  templateUrl: './seed-sheet.html',
  styleUrl: './seed-sheet.css',
})
export class SeedSheet {
  readonly semillaInput = input.required<SeedSheetData>();
  readonly wateringConfirmed = output<void>();
  readonly sprouted = output<void>();
  readonly regadaHoy = computed(() => this.semillaInput().regadaHoy);
  readonly convirtiendo = input(false);
  readonly errorConversion = input(false);

  readonly diasDesdeSiembra = computed(() => {
    const siembra = new Date(this.semillaInput().fechaSiembra);
    const hoy = new Date();
    const diffTime = Math.abs(hoy.getTime() - siembra.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  });

  readonly diasFaltantes = computed(() => {
    const faltantes = this.semillaInput().diasEstimadosGerminacion - this.diasDesdeSiembra();
    return faltantes > 0 ? faltantes : 0;
  });

  readonly progresoGerminacion = computed(() => {
    const transcurridos = this.diasDesdeSiembra();
    const total = this.semillaInput().diasEstimadosGerminacion;
    const porcentaje = (transcurridos / total) * 100;
    return porcentaje > 100 ? 100 : Math.round(porcentaje);
  });

  readonly estadoGerminacion = computed(() => {
    const progreso = this.progresoGerminacion();
    if (progreso >= 100) return 'Lista para Brotar';
    if (progreso >= 50) return 'Germinación Avanzada';
    return 'En proceso';
  });

  confirmarRiego(): void {
    this.wateringConfirmed.emit();
  }

  registrarBrote(): void {
    this.sprouted.emit();
  }
}

export { SeedSheet as FichaSemilla };
