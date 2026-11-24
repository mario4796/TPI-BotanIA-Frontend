import { Component, computed, input, output, signal, inject } from '@angular/core';
import { finalize } from 'rxjs';
import { SeedlingMilestone, SeedlingSheetData, CalendarioItemDto } from '../../models/plant.model';
import { PlantCareApiService } from '../../services/plant-care-api.service';
import { NotificationStore } from '../../../notifications/services/notification.store';
import { ProfilePhotoButton } from '../profile-photo-button/profile-photo-button';

export type Plantin = SeedlingSheetData;
export type { SeedlingSheetData, CalendarioItemDto };

@Component({
  selector: 'app-seedling-sheet',
  standalone: true,
  imports: [ProfilePhotoButton],
  templateUrl: './seedling-sheet.html',
  styleUrl: './seedling-sheet.css',
})
export class SeedlingSheet {
  private readonly plantApi = inject(PlantCareApiService);

  // Inputs de datos
  readonly seedlingInput = input.required<SeedlingSheetData>();

  readonly calendario = computed(() => this.seedlingInput().calendario || []);

  // Tareas completadas localmente de manera optimista
  readonly localCompletedTaskIds = signal<Set<string>>(new Set<string>());

  readonly calendarioList = computed(() => {
    const completedSet = this.localCompletedTaskIds();
    return this.calendario().map((tarea) => {
      if (completedSet.has(tarea.id)) {
        return { ...tarea, status: 'completed' };
      }
      return tarea;
    });
  });

  // Inputs de estado
  readonly isTransplanting = input(false);
  readonly isUploadingPhoto = input(false);
  readonly isSavingProgress = input(false);
  readonly photoUploadError = input(false);
  readonly progressSaveError = input(false);
  readonly transplantError = input(false);

  // Outputs
  readonly transplanted = output<void>();
  readonly photoSelected = output<File>();
  readonly progressChanged = output<SeedlingMilestone[]>();
  readonly tasksChanged = output<void>();
  readonly taskPendingId = signal<string | null>(null);
  readonly taskActionError = signal(false);

  readonly photoSelectionError = signal('');

  // INYECCIÓN DEL STORE DE NOTIFICACIONES (Cuidados diarios)
  readonly notificationStore = inject(NotificationStore);

  readonly plant = computed(() => this.seedlingInput());

  // Computamos las tareas urgentes/diarias para ESTE plantín en específico
  readonly cuidadosDiarios = computed(() => {
    const currentPlantId = this.plant().id;
    let weatherShown = false;
    return this.notificationStore.notifications().filter((notification) => {
      if (notification.targetId !== currentPlantId) return false;
      if (notification.sourceType !== 'weather') return true;
      if (weatherShown) return false;
      weatherShown = true;
      return true;
    });
  });

  readonly acclimationStages: {
    id: SeedlingMilestone;
    label: string;
    description: string;
  }[] = [
    {
      id: 'cotyledons',
      label: 'Cotiledones',
      description: 'Las primeras hojas embrionarias se desplegaron.',
    },
    {
      id: 'true_leaves',
      label: 'Hojas verdaderas',
      description: 'Apareció el primer par de hojas propias de la especie.',
    },
    {
      id: 'hardened_stem',
      label: 'Tallo endurecido',
      description: 'El tallo está firme y preparado para el trasplante.',
    },
  ];

  readonly acclimationStageLabel = computed(() => {
    switch (this.plant().acclimationStage) {
      case 'cotyledons':
        return 'Cotiledones';
      case 'true_leaves':
        return 'Hojas verdaderas';
      case 'hardened_stem':
        return 'Tallo endurecido';
    }
  });

  readonly daysSinceSprout = computed(() => {
    const [year, month, day] = this.plant().sproutDate.split('-').map(Number);
    const sproutDate = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.max(0, Math.floor((today.getTime() - sproutDate.getTime()) / 86_400_000));
  });

  readonly daysUntilTransplantAge = computed(() => Math.max(0, 15 - this.daysSinceSprout()));

  readonly allMilestonesComplete = computed(() =>
    this.acclimationStages.every((stage) => this.isMilestoneCompleted(stage.id)),
  );

  readonly isMoistureOptimal = computed(() => {
    const moisture = this.plant().moisture;
    if (moisture === null) return false;
    return moisture >= 50 && moisture <= 65;
  });

  readonly moistureProgress = computed(() => {
    const moisture = this.plant().moisture;
    return moisture === null ? 0 : Math.max(0, Math.min(moisture, 100));
  });

  formattedSproutDate(): string {
    const [year, month, day] = this.plant().sproutDate.split('-').map(Number);
    return new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' }).format(
      new Date(year, month - 1, day),
    );
  }

  isMilestoneCompleted(milestone: SeedlingMilestone): boolean {
    return this.plant().completedMilestones.includes(milestone);
  }

  canCompleteMilestone(milestone: SeedlingMilestone): boolean {
    const index = this.acclimationStages.findIndex((stage) => stage.id === milestone);
    return (
      index === 0 ||
      (index > 0 &&
        this.acclimationStages
          .slice(0, index)
          .every((stage) => this.isMilestoneCompleted(stage.id)))
    );
  }

  onMilestoneChange(milestone: SeedlingMilestone, event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    const checked = checkbox.checked;
    // Evitamos que cambie la UI si no está permitido
    checkbox.checked = this.isMilestoneCompleted(milestone);
    this.toggleMilestone(milestone, checked);
  }

  stageStatus(milestone: SeedlingMilestone): 'completed' | 'active' | 'future' {
    if (this.isMilestoneCompleted(milestone)) return 'completed';
    if (this.plant().acclimationStage === milestone) return 'active';
    return 'future';
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const photo = input.files?.[0];
    input.value = '';
    this.photoSelectionError.set('');

    if (!photo) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)) {
      this.photoSelectionError.set('Elegí una imagen JPG, PNG o WebP.');
      return;
    }
    if (photo.size > 12 * 1024 * 1024) {
      this.photoSelectionError.set('La imagen no puede superar los 12 MB.');
      return;
    }
    this.photoSelected.emit(photo);
  }

  toggleMilestone(milestone: SeedlingMilestone, checked: boolean): void {
    if (this.isSavingProgress()) return;

    const index = this.acclimationStages.findIndex((stage) => stage.id === milestone);
    const current = this.plant().completedMilestones;

    if (checked) {
      if (!this.canCompleteMilestone(milestone)) return;
      this.progressChanged.emit([
        ...current.filter(
          (item) => this.acclimationStages.findIndex((stage) => stage.id === item) < index,
        ),
        milestone,
      ]);
      return;
    }

    this.progressChanged.emit(
      current.filter(
        (item) => this.acclimationStages.findIndex((stage) => stage.id === item) < index,
      ),
    );
  }

  registrarTrasplante(): void {
    this.transplanted.emit();
  }

  // Resolver cuidados desde las notificaciones
  completarCuidado(id: string): void {
    const notification = this.notificationStore.notifications().find((item) => item.id === id);
    const task = notification?.sourceType === 'task'
      ? this.getTaskForNotification(notification.sourceId)
      : undefined;
    this.notificationStore.markAsResolved(id);
    if (task) {
      this.localCompletedTaskIds.update((set) => new Set(set).add(task.id));
    }
    this.tasksChanged.emit();
  }

  // Completar tarea directamente desde la lista de cuidados diarios
  completeTask(task: CalendarioItemDto): void {
    if (task.status !== 'pending' || this.taskPendingId()) return;

    // Marcado optimista en el calendario
    this.localCompletedTaskIds.update((set) => new Set(set).add(task.id));

    if (task.actionType === 'water') {
      this.recordWateringTask(task);
      return;
    }

    this.taskActionError.set(false);
    this.taskPendingId.set(task.id);
    this.plantApi
      .completeDiagnosisTask(this.plant().id, task.id)
      .pipe(finalize(() => this.taskPendingId.set(null)))
      .subscribe({
        next: () => {
          this.notificationStore.loadNotifications();
          this.tasksChanged.emit();
        },
        error: () => this.taskActionError.set(true),
      });
  }

  // Busca la tarea correspondiente a la notificación
  getTaskForNotification(sourceId: string): CalendarioItemDto | undefined {
    return this.calendario().find((t) => t.id === sourceId);
  }

  calendarTaskLabel(task: CalendarioItemDto): string {
    if (task.actionType === 'water') return 'Riego';
    if (task.actionType === 'diagnosis') return 'Diagnóstico';
    return task.tarea;
  }

  recordWateringTask(task: CalendarioItemDto): void {
    if (task.actionType !== 'water' || task.status !== 'pending' || this.taskPendingId()) return;

    // Marcado optimista en el calendario
    this.localCompletedTaskIds.update((set) => new Set(set).add(task.id));
    this.taskActionError.set(false);
    this.taskPendingId.set(task.id);
    this.plantApi
      .recordWatering(this.plant().id, { taskId: task.id, watered: true })
      .pipe(finalize(() => this.taskPendingId.set(null)))
      .subscribe({
        next: () => {
          this.notificationStore.loadNotifications();
          this.tasksChanged.emit();
        },
        error: () => this.taskActionError.set(true),
      });
  }
}