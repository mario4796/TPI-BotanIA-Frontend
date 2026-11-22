import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ThemeService } from '../../../../core/services/theme/theme.service';
import { CaregiverArea, CaregiverPlant, PlantTaskItem } from '../../models/travel-mode.models';
import { CaregiverService } from '../../services/caregiver.service';

interface EnrichedCaregiverPlant extends CaregiverPlant {
  areaName: string;
  isWateredToday?: boolean;
  wateredAt?: string;
}

@Component({
  selector: 'app-caregiver-view',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './caregiver-view.html',
  styleUrl: './caregiver-view.css',
})
export class CaregiverView implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly caregiverService = inject(CaregiverService);
  readonly themeService = inject(ThemeService);

  readonly token = signal<string>('');
  readonly loading = signal<boolean>(true);
  readonly errorType = signal<'not_found' | 'expired_or_revoked' | 'network' | 'no_token' | null>(null);
  readonly errorMessage = signal<string>('');

  readonly areas = signal<CaregiverArea[]>([]);
  readonly selectedAreaId = signal<string>('all');
  readonly filterOnlyPending = signal<boolean>(false);

  readonly wateringPlantIds = signal<Set<string>>(new Set());
  readonly wateredPlantIds = signal<Set<string>>(new Set());
  readonly toastMessage = signal<string | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  // Optional note field per plant
  readonly notesMap = signal<Record<string, string>>({});
  readonly showNoteInputMap = signal<Record<string, boolean>>({});

  readonly allPlants = computed<EnrichedCaregiverPlant[]>(() => {
    const list: EnrichedCaregiverPlant[] = [];
    const watered = this.wateredPlantIds();

    for (const area of this.areas()) {
      for (const plant of area.plants) {
        const hasCompletedWaterTask = plant.tasks.some(
          (t) => (t.actionType === 'water' || t.actionType === 'watering') && t.status === 'completed',
        );
        const isLocallyWatered = watered.has(plant.id);

        list.push({
          ...plant,
          areaName: area.name,
          isWateredToday: hasCompletedWaterTask || isLocallyWatered,
        });
      }
    }
    return list;
  });

  readonly filteredPlants = computed<EnrichedCaregiverPlant[]>(() => {
    let list = this.allPlants();
    const areaId = this.selectedAreaId();
    const onlyPending = this.filterOnlyPending();

    if (areaId !== 'all') {
      const targetArea = this.areas().find((a) => a.id === areaId);
      if (targetArea) {
        list = list.filter((p) => p.areaName === targetArea.name);
      }
    }

    if (onlyPending) {
      list = list.filter((p) => !p.isWateredToday);
    }

    return list;
  });

  readonly totalPlantsCount = computed(() => this.allPlants().length);

  readonly pendingWaterCount = computed(() => {
    return this.allPlants().filter((p) => !p.isWateredToday).length;
  });

  readonly wateredTodayCount = computed(() => {
    return this.allPlants().filter((p) => p.isWateredToday).length;
  });

  ngOnInit(): void {
    const routeToken =
      this.route.snapshot.paramMap.get('token') ||
      this.route.snapshot.queryParamMap.get('token');

    if (!routeToken || !routeToken.trim()) {
      this.errorType.set('no_token');
      this.errorMessage.set('No se proporcionó ningún token de acceso.');
      this.loading.set(false);
      return;
    }

    this.token.set(routeToken.trim());
    this.loadGarden();
  }

  loadGarden(): void {
    const tok = this.token();
    if (!tok) return;

    this.loading.set(true);
    this.errorType.set(null);
    this.errorMessage.set('');

    this.caregiverService.getGarden(tok).subscribe({
      next: (areas) => {
        this.areas.set(areas);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        if (err instanceof HttpErrorResponse) {
          if (err.status === 404) {
            this.errorType.set('not_found');
            this.errorMessage.set('El enlace no es válido o ya no existe.');
          } else if (err.status === 400) {
            this.errorType.set('expired_or_revoked');
            this.errorMessage.set(
              'Este modo viaje ha finalizado o fue cancelado por el dueño del jardín.',
            );
          } else {
            this.errorType.set('network');
            this.errorMessage.set('No pudimos cargar el jardín. Revisá tu conexión a internet.');
          }
        } else {
          this.errorType.set('network');
          this.errorMessage.set('Ocurrió un error inesperado al conectar con el servidor.');
        }
      },
    });
  }

  waterPlant(plant: EnrichedCaregiverPlant): void {
    const tok = this.token();
    if (!tok || plant.isWateredToday || this.isWatering(plant.id)) return;

    // Find pending water task if any
    const pendingTask = plant.tasks.find(
      (t) => (t.actionType === 'water' || t.actionType === 'watering') && t.status === 'pending',
    );

    const note = this.notesMap()[plant.id]?.trim() || undefined;

    this.setWatering(plant.id, true);

    this.caregiverService
      .recordCare(tok, plant.id, 'water', {
        taskId: pendingTask?.id,
        notes: note,
      })
      .subscribe({
        next: () => {
          this.setWatering(plant.id, false);
          this.markAsWatered(plant.id);
          this.showToast(`¡Genial! Registraste el riego de "${plant.name}".`);
          // Clear note input
          this.toggleNoteInput(plant.id, false);
        },
        error: (err: unknown) => {
          this.setWatering(plant.id, false);
          let msg = 'No se pudo registrar el riego. Intentá de nuevo.';
          if (err instanceof HttpErrorResponse) {
            if (err.status === 400) {
              msg = 'Este modo viaje ya finalizó o la tarea ya fue completada.';
            } else if (err.status === 404) {
              msg = 'La planta no fue encontrada o ya no está disponible.';
            }
          }
          this.showToast(msg);
        },
      });
  }

  completeDiagnosis(plant: EnrichedCaregiverPlant, task: PlantTaskItem): void {
    const tok = this.token();
    if (!tok || task.status === 'completed' || this.isWatering(plant.id)) return;

    this.setWatering(plant.id, true);

    this.caregiverService
      .recordCare(tok, plant.id, 'diagnosis', { taskId: task.id })
      .subscribe({
        next: () => {
          this.setWatering(plant.id, false);
          // Mark task as completed in plant
          task.status = 'completed';
          this.showToast(`Revisión de "${plant.name}" completada con éxito.`);
        },
        error: () => {
          this.setWatering(plant.id, false);
          this.showToast('No se pudo completar la tarea. Intentá de nuevo.');
        },
      });
  }

  isWatering(plantId: string): boolean {
    return this.wateringPlantIds().has(plantId);
  }

  private setWatering(plantId: string, value: boolean): void {
    const current = new Set(this.wateringPlantIds());
    if (value) current.add(plantId);
    else current.delete(plantId);
    this.wateringPlantIds.set(current);
  }

  private markAsWatered(plantId: string): void {
    const current = new Set(this.wateredPlantIds());
    current.add(plantId);
    this.wateredPlantIds.set(current);
  }

  toggleNoteInput(plantId: string, open?: boolean): void {
    const current = { ...this.showNoteInputMap() };
    current[plantId] = open !== undefined ? open : !current[plantId];
    this.showNoteInputMap.set(current);
  }

  setNote(plantId: string, text: string): void {
    const current = { ...this.notesMap() };
    current[plantId] = text;
    this.notesMap.set(current);
  }

  private showToast(msg: string): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMessage.set(msg);
    this.toastTimer = setTimeout(() => this.toastMessage.set(null), 3500);
  }

  getPlantImage(plant: CaregiverPlant): string {
    return plant.image && plant.image.trim() ? plant.image : '/assets/plant-card.jpg';
  }

  formatMoisture(moisture?: number | null): string {
    if (moisture === null || moisture === undefined) return 'Sin sensor';
    return `${Math.round(moisture)}%`;
  }
}
