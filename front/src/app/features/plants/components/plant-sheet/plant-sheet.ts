import { Component, input, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantSheetData } from '../../models/plant.model';
import { NotificationStore } from '../../../notifications/services/notification.store';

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
  readonly notificationStore = inject(NotificationStore); // Inyectamos el store

  // Computamos automáticamente solo las notificaciones activas para esta planta
  readonly cuidadosDiarios = computed(() => {
    const currentPlantId = this.plantaActual().id;
    return this.notificationStore.notifications().filter(n => n.targetId === currentPlantId);
  });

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

  // Método para completar la tarea desde la ficha
  completarCuidado(id: string): void {
    this.notificationStore.markAsResolved(id);
  }
}