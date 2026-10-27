import { Component, computed, input, output, signal, inject } from '@angular/core';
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
  readonly tasksChanged = output<void>();

  readonly regadaHoy = computed(() => this.semillaInput().regadaHoy);
  readonly errorRiego = input(false);
  readonly convirtiendo = input(false);
  readonly errorConversion = input(false);

  // Estado local reactivo optimista para que el calendario se actualice al instante sin recargar
  readonly localWateredToday = signal<boolean | null>(null);
  readonly localCompletedTaskIds = signal<Set<string>>(new Set<string>());

  readonly isRegadaHoy = computed(() => this.localWateredToday() ?? this.regadaHoy());

  readonly calendarioList = computed(() => {
    const watered = this.isRegadaHoy();
    const completedSet = this.localCompletedTaskIds();
    return this.calendario().map((tarea) => {
      if (completedSet.has(tarea.id) || (watered && (tarea.esHoy || tarea.actionType === 'water'))) {
        return { ...tarea, status: 'completed' };
      }
      return tarea;
    });
  });

  // Inyección del Store de Notificaciones
  readonly notificationStore = inject(NotificationStore);

  // Filtramos las tareas/notificaciones solo para esta semilla
  readonly cuidadosDiarios = computed(() => {
    const currentPlantId = this.semillaInput().id;
    return this.notificationStore.notifications().filter((n) => n.targetId === currentPlantId);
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

  // Completa la notificación/tarea desde la ficha
  completarCuidado(id: string): void {
    this.notificationStore.markAsResolved(id);
    this.localCompletedTaskIds.update((set) => new Set(set).add(id));
    this.tasksChanged.emit();
  }

  // Método que emite el evento cuando el usuario confirma el riego de la semilla
  confirmarRiego(): void {
    if (this.isRegadaHoy()) return;

    // Actualización optimista inmediata en la interfaz y en el calendario
    this.localWateredToday.set(true);
    for (const t of this.calendario()) {
      if (t.esHoy || t.actionType === 'water') {
        this.localCompletedTaskIds.update((set) => new Set(set).add(t.id));
      }
    }
    this.wateringConfirmed.emit();
    this.tasksChanged.emit();
  }
}
