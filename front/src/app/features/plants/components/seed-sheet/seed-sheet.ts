import { Component, computed, input, output, inject } from '@angular/core';
import { SeedSheetData, CalendarioItemDto } from '../../models/plant.model';
import { NotificationStore } from '../../../notifications/services/notification.store';

export type Semilla = SeedSheetData;
export type { SeedSheetData, CalendarioItemDto };

@Component({
  selector: 'app-seed-sheet',
  standalone: true,
  templateUrl: './seed-sheet.html',
  styleUrl: './seed-sheet.css',
})
export class SeedSheet {
  readonly semillaInput = input.required<SeedSheetData>();
  
  readonly calendario = computed(() => this.semillaInput().calendario || []);

  readonly wateringConfirmed = output<void>();
  readonly sprouted = output<void>();
  readonly regadaHoy = computed(() => this.semillaInput().regadaHoy);
  readonly errorRiego = input(false);
  readonly convirtiendo = input(false);
  readonly errorConversion = input(false);

  // Inyección del Store de Notificaciones
  readonly notificationStore = inject(NotificationStore);

  // Filtramos las tareas/notificaciones solo para esta semilla
  readonly cuidadosDiarios = computed(() => {
    const currentPlantId = this.semillaInput().id;
    return this.notificationStore.notifications().filter(n => n.targetId === currentPlantId);
  });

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

  registrarBrote(): void {
    this.sprouted.emit();
  }

  // MÉTODO NUEVO: Completa la notificación/tarea desde la ficha
  completarCuidado(id: string): void {
    this.notificationStore.markAsResolved(id);
  }

  // Método que emite el evento cuando el usuario confirma el riego de la semilla
  confirmarRiego(): void {
    if (this.regadaHoy()) return;
    this.wateringConfirmed.emit();
  }
}