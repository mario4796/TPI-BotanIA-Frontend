import { Component, computed, input, signal } from '@angular/core';

export interface Semilla {
  id: number | string;
  nombre: string;
  nombreCientifico: string;
  imagenUrl: string;
  fechaSiembra: string;
  ubicacion: string;
  diasEstimadosGerminacion: number;
  regadaHoy: boolean;
  notas: string;
}

export type SeedSheetData = Semilla;

@Component({
  selector: 'app-seed-sheet',
  standalone: true,
  templateUrl: './seed-sheet.html',
  styleUrl: './seed-sheet.css',
})
export class SeedSheet {
  readonly semillaInput = input<Semilla>({
    id: 'sem-001',
    nombre: 'Tomate Platense',
    nombreCientifico: 'Solanum lycopersicum',
    imagenUrl: '/plants/seedling.png',
    fechaSiembra: '2026-09-29',
    ubicacion: 'Almácigo Cocina',
    diasEstimadosGerminacion: 14,
    regadaHoy: false,
    notas: 'Semillas orgánicas guardadas de la temporada anterior.',
  });

  readonly regadaHoy = signal<boolean>(false);

  constructor() {
    this.regadaHoy.set(this.semillaInput().regadaHoy);
  }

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
    this.regadaHoy.set(true);
    console.log(`Humedad confirmada para la semilla: ${this.semillaInput().nombre}`);
  }

  registrarBrote(): void {
    console.log('¡La semilla ha brotado! Iniciando flujo de conversión a Planta...');
  }
}

export { SeedSheet as FichaSemilla };
