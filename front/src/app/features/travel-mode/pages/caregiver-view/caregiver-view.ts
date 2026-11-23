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
  readonly errorType = signal<'not_found' | 'expired_or_revoked' | 'network' | 'no_token' | null>(
    null,
  );
  readonly errorMessage = signal<string>('');

  readonly areas = signal<CaregiverArea[]>([]);
  readonly selectedAreaId = signal<string>('all');
  readonly filterOnlyPending = signal<boolean>(false);

  readonly completingTaskIds = signal<Set<string>>(new Set());
  readonly completedTaskIds = signal<Set<string>>(new Set());
  readonly wateredPlantIds = signal<Set<string>>(new Set());
  readonly toastMessage = signal<string | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  // Comentario por tarea
  readonly openTaskNoteIds = signal<Set<string>>(new Set());
  readonly taskNotesMap = signal<Record<string, string>>({});

  readonly allPlants = computed<EnrichedCaregiverPlant[]>(() => {
    const list: EnrichedCaregiverPlant[] = [];
    const watered = this.wateredPlantIds();
    const completedTasks = this.completedTaskIds();

    for (const area of this.areas()) {
      for (const plant of area.plants) {
        const mappedTasks = (plant.tasks || []).map((t) => ({
          ...t,
          status: t.status === 'completed' || completedTasks.has(t.id) ? 'completed' : t.status,
        }));

        const hasCompletedWaterTask = mappedTasks.some(
          (t) =>
            (t.actionType === 'water' || t.actionType === 'watering') && t.status === 'completed',
        );
        const isLocallyWatered = watered.has(plant.id);

        list.push({
          ...plant,
          tasks: mappedTasks,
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
      list = list.filter((p) => this.hasPendingWater(p));
    }

    return list;
  });

  readonly pendingWaterCount = computed(() => {
    return this.allPlants().filter((p) => this.hasPendingWater(p)).length;
  });

  readonly totalPlantsCount = computed(() => this.allPlants().length);

  readonly wateredTodayCount = computed(() => {
    return this.allPlants().filter((p) => p.isWateredToday).length;
  });

  ngOnInit(): void {
    const routeToken =
      this.route.snapshot.paramMap.get('token') || this.route.snapshot.queryParamMap.get('token');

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

  tasksByCategory(
    plant: EnrichedCaregiverPlant,
    category: 'water' | 'climate' | 'diagnosis',
  ): PlantTaskItem[] {
    const tasks = plant.tasks || [];
    if (category === 'water') {
      return tasks
        .filter((t) => t.actionType === 'water' || t.actionType === 'watering')
        .slice(0, 1);
    }
    if (category === 'climate') {
      return tasks.filter((t) => t.actionType === 'climate').slice(0, 1);
    }
    return tasks
      .filter(
        (t) =>
          t.actionType !== 'water' && t.actionType !== 'watering' && t.actionType !== 'climate',
      )
      .slice(0, 1);
  }

  isTaskCompleted(plant: EnrichedCaregiverPlant, task: PlantTaskItem): boolean {
    if (task.status === 'completed' || this.completedTaskIds().has(task.id)) {
      return true;
    }
    if ((task.actionType === 'water' || task.actionType === 'watering') && plant.isWateredToday) {
      return true;
    }
    return false;
  }

  isCompletingTask(taskId: string): boolean {
    return this.completingTaskIds().has(taskId);
  }

  isTaskNoteOpen(taskId: string): boolean {
    return this.openTaskNoteIds().has(taskId);
  }

  openTaskNote(taskId: string): void {
    const next = new Set(this.openTaskNoteIds());
    next.add(taskId);
    this.openTaskNoteIds.set(next);
  }

  closeTaskNote(taskId: string): void {
    const next = new Set(this.openTaskNoteIds());
    next.delete(taskId);
    this.openTaskNoteIds.set(next);
  }

  setTaskNote(taskId: string, text: string): void {
    const current = { ...this.taskNotesMap() };
    current[taskId] = text;
    this.taskNotesMap.set(current);
  }

  submitTaskNote(plant: EnrichedCaregiverPlant, task: PlantTaskItem): void {
    const note = (this.taskNotesMap()[task.id] || '').trim();
    this.closeTaskNote(task.id);
    if (note) {
      this.showToast(
        `Nota guardada. Tocá el check para enviarla al completar "${task.title}" (${plant.name}).`,
      );
    }
  }

  toggleTaskCheck(plant: EnrichedCaregiverPlant, task: PlantTaskItem): void {
    const tok = this.token();
    if (!tok || this.isTaskCompleted(plant, task) || this.isCompletingTask(task.id)) return;

    const isWater = task.actionType === 'water' || task.actionType === 'watering';
    const isClimate = task.actionType === 'climate';
    const category: 'water' | 'climate' | 'diagnosis' = isWater
      ? 'water'
      : isClimate
        ? 'climate'
        : 'diagnosis';
    const careType = isWater ? 'water' : isClimate ? 'climate' : task.actionType || 'diagnosis';
    const note = this.taskNotesMap()[task.id]?.trim() || undefined;

    this.setCompletingTask(task.id, true);

    this.caregiverService
      .recordCare(tok, plant.id, careType, { taskId: task.id, notes: note })
      .subscribe({
        next: () => {
          this.setCompletingTask(task.id, false);
          // Marca como completadas todas las tareas de esa categoría en esta planta
          for (const sameCategoryTask of this.tasksByCategory(plant, category)) {
            this.markTaskCompleted(sameCategoryTask.id);
          }
          if (isWater) {
            this.markAsWatered(plant.id);
            this.showToast(`¡Genial! Registraste el riego de "${plant.name}".`);
          } else {
            this.showToast(`Tarea "${task.title}" completada en "${plant.name}".`);
          }
        },
        error: (err: unknown) => {
          this.setCompletingTask(task.id, false);
          let msg = 'No se pudo completar la tarea. Intentá de nuevo.';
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

  private setCompletingTask(taskId: string, value: boolean): void {
    const current = new Set(this.completingTaskIds());
    if (value) current.add(taskId);
    else current.delete(taskId);
    this.completingTaskIds.set(current);
  }

  private markTaskCompleted(taskId: string): void {
    const current = new Set(this.completedTaskIds());
    current.add(taskId);
    this.completedTaskIds.set(current);
  }

  private markAsWatered(plantId: string): void {
    const current = new Set(this.wateredPlantIds());
    current.add(plantId);
    this.wateredPlantIds.set(current);
  }

  private showToast(msg: string): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMessage.set(msg);
    this.toastTimer = setTimeout(() => this.toastMessage.set(null), 3500);
  }

  getPlantImage(plant: CaregiverPlant): string {
    return plant.image && plant.image.trim() ? plant.image : '/assets/plant-card.jpg';
  }

  hasPendingWater(plant: EnrichedCaregiverPlant): boolean {
    const waterTasks = (plant.tasks || []).filter(
      (t) => t.actionType === 'water' || t.actionType === 'watering',
    );
    return waterTasks.some((t) => !this.isTaskCompleted(plant, t));
  }
}
