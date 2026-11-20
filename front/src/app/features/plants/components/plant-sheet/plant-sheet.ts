import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { EvaluationContextSummary } from '../evaluation-context-summary/evaluation-context-summary';
import { EvaluationFeedbackForm } from '../evaluation-feedback-form/evaluation-feedback-form';
import { PlantComparisonDiagnosis, PlantSheetData, CalendarioItemDto } from '../../models/plant.model';
import { PlantCareApiService } from '../../services/plant-care-api.service';
import {
  PlantDiagnosisApiService,
  PlantPhotoTimelineEntry,
} from '../../services/plant-diagnosis-api.service';
import { NotificationStore } from '../../../notifications/services/notification.store';

export type PlantaFicha = PlantSheetData;
export type { PlantSheetData };

@Component({
  selector: 'app-plant-sheet',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    EvaluationContextSummary,
    EvaluationFeedbackForm,
  ],
  templateUrl: './plant-sheet.html',
  styleUrl: './plant-sheet.css',
})
export class PlantSheet implements OnDestroy, OnInit {
  private readonly plantApi = inject(PlantDiagnosisApiService);
  private readonly plantCareApi = inject(PlantCareApiService);
  readonly plantaActual = input.required<PlantSheetData>();
  readonly archiving = input(false);
  readonly archiveError = input(false);
  readonly tasksChanged = output<void>();
  readonly archiveRequested = output<void>();

  readonly diagnosis = signal<PlantComparisonDiagnosis | null>(null);
  readonly diagnosisLoading = signal(false);
  readonly diagnosisError = signal<string | null>(null);
  readonly currentPhotoPreview = signal<string | null>(null);
  readonly referencePhotoUrl = signal<string | null>(null);
  readonly currentPhotoUrl = signal<string | null>(null);
  readonly photoTimeline = signal<PlantPhotoTimelineEntry[]>([]);
  readonly photoTimelineError = signal(false);
  readonly photoActionError = signal<string | null>(null);
  readonly photoActionPending = signal<string | null>(null);
  readonly diagnosisPanelOpen = signal(false);
  readonly taskActionType = signal<'water' | 'diagnosis'>('water');
  readonly taskTitle = signal('');
  readonly taskInstructions = signal('');
  readonly taskDueAt = signal('');
  readonly taskPendingId = signal<string | null>(null);
  readonly taskError = signal(false);
  readonly creatingTask = signal(false);

  // Registro local de tareas completadas de forma optimista
  readonly localCompletedTaskIds = signal<Set<string>>(new Set<string>());

  readonly notificationStore = inject(NotificationStore);

  // Computamos automáticamente solo las notificaciones activas para esta planta
  readonly cuidadosDiarios = computed(() => {
    const currentPlantId = this.plantaActual().id;
    let weatherShown = false;
    return this.notificationStore.notifications().filter((notification) => {
      if (notification.targetId !== currentPlantId) return false;
      if (notification.sourceType !== 'weather') return true;
      if (weatherShown) return false;
      weatherShown = true;
      return true;
    });
  });

  // Lista de calendario enriquecida con los estados optimistas completados
  readonly calendarioList = computed(() => {
    const completedSet = this.localCompletedTaskIds();
    return (this.plantaActual().calendario || []).map((tarea) => {
      if (completedSet.has(tarea.id)) {
        return { ...tarea, status: 'completed' };
      }
      return tarea;
    });
  });

  ngOnInit(): void {
    this.refreshPhotoTimeline();
  }

  ngOnDestroy(): void {
    this.revokeCurrentPhotoPreview();
  }

  selectDiagnosisPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const photo = input.files?.[0];
    input.value = '';
    if (!photo) {
      return;
    }

    this.revokeCurrentPhotoPreview();
    this.diagnosis.set(null);
    this.diagnosisError.set(null);
    this.currentPhotoUrl.set(null);
    this.referencePhotoUrl.set(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) || photo.size > 12 * 1024 * 1024) {
      this.diagnosisError.set('Elegí una imagen JPG, PNG o WEBP de hasta 12 MB.');
      this.diagnosisPanelOpen.set(true);
      return;
    }
    this.currentPhotoPreview.set(URL.createObjectURL(photo));
    const latestSavedPhoto = this.photoTimeline().at(-1);
    this.referencePhotoUrl.set(latestSavedPhoto?.url ?? this.plantaActual().imagenUrl);
    this.diagnosisPanelOpen.set(true);
    this.diagnosisLoading.set(true);

    this.plantApi.diagnosePlantByPhotoComparison(this.plantaActual().id, photo).subscribe({
      next: (result) => {
        this.diagnosis.set(result);
        this.referencePhotoUrl.set(this.plantApi.getPlantPhotoUrl(result.referencePhotoStorageKey));
        this.currentPhotoUrl.set(this.plantApi.getPlantPhotoUrl(result.currentPhotoStorageKey));
        this.refreshPhotoTimeline();
        this.diagnosisLoading.set(false);
      },
      error: (error: unknown) => {
        const detail = error instanceof HttpErrorResponse ? error.error?.detail : null;
        this.diagnosisError.set(
          typeof detail === 'string'
            ? detail
            : 'No se pudo completar la comparación. Verificá la conexión con el servidor y que LM Studio esté disponible; la foto no se guardó.',
        );
        this.diagnosisLoading.set(false);
      },
    });
  }

  private refreshPhotoTimeline(): void {
    this.photoTimelineError.set(false);
    this.plantApi.getPlantPhotoTimeline(this.plantaActual().id).subscribe({
      next: (photos) => this.photoTimeline.set(photos),
      error: () => this.photoTimelineError.set(true),
    });
  }

  archivePhoto(photo: PlantPhotoTimelineEntry): void {
    if (!globalThis.confirm(`¿Archivar la foto del ${new Date(photo.capturedAt).toLocaleString()}? Podés conservarla, pero dejará de aparecer en esta línea de tiempo.`)) {
      return;
    }

    this.updatePhoto(photo, 'archive');
  }

  deletePhoto(photo: PlantPhotoTimelineEntry): void {
    if (!globalThis.confirm(`¿Eliminar definitivamente la foto del ${new Date(photo.capturedAt).toLocaleString()} y su diagnóstico asociado? Esta acción no se puede deshacer.`)) {
      return;
    }

    this.updatePhoto(photo, 'delete');
  }

  private updatePhoto(photo: PlantPhotoTimelineEntry, action: 'archive' | 'delete'): void {
    this.photoActionError.set(null);
    this.photoActionPending.set(photo.id);
    const request = action === 'archive'
      ? this.plantApi.archivePlantPhoto(this.plantaActual().id, photo.id)
      : this.plantApi.deletePlantPhoto(this.plantaActual().id, photo.id);

    request.subscribe({
      next: () => {
        this.photoTimeline.update((photos) => photos.filter((item) => item.id !== photo.id));
        this.photoActionPending.set(null);
        if (this.referencePhotoUrl() === photo.url) {
          this.referencePhotoUrl.set(null);
        }
        if (this.currentPhotoUrl() === photo.url) {
          this.currentPhotoUrl.set(null);
        }
      },
      error: () => {
        this.photoActionError.set(
          action === 'archive'
            ? 'No se pudo archivar la foto. Intentá de nuevo.'
            : 'No se pudo eliminar la foto y su diagnóstico. Intentá de nuevo.',
        );
        this.photoActionPending.set(null);
      },
    });
  }

  photoKindLabel(kind: string): string {
    return kind === 'profile' ? 'Foto inicial' : kind === 'diagnosis' ? 'Seguimiento' : 'Foto';
  }

  photoHealthLabel(status: PlantPhotoTimelineEntry['healthStatus']): string {
    switch (status) {
      case 'healthy':
        return 'Saludable';
      case 'recovering':
        return 'Recuperándose';
      case 'stable':
        return 'Estable';
      case 'mild_stress':
        return 'Atención';
      case 'worsening':
        return 'Empeorando';
      case 'critical':
        return 'Crítico';
      case 'unknown':
      case null:
        return 'Sin diagnóstico';
    }
  }

  currentPlantHealthLabel(): string {
    const latestPhoto = this.photoTimeline().at(-1);
    return latestPhoto
      ? this.photoHealthLabel(latestPhoto.healthStatus)
      : this.plantaActual().diagnostico.estado;
  }

  diagnosisStatusLabel(status: PlantComparisonDiagnosis['healthStatus']): string {
    switch (status) {
      case 'healthy':
        return 'Buen estado';
      case 'recovering':
        return 'Recuperándose';
      case 'stable':
        return 'Sin cambios visibles';
      case 'mild_stress':
        return 'Señales de estrés';
      case 'worsening':
        return 'Empeorando';
      case 'critical':
        return 'Deterioro importante';
      default:
        return 'No concluyente';
    }
  }

  closeDiagnosis(): void {
    this.diagnosisPanelOpen.set(false);
  }

  comparisonRecommendations(result: PlantComparisonDiagnosis): string[] {
    if (result.contextualRecommendations && result.contextualRecommendations.length > 0) {
      return result.contextualRecommendations;
    }
    return result.recommendations;
  }

  usesContextualRecommendations(result: PlantComparisonDiagnosis): boolean {
    return (result.contextualRecommendations?.length ?? 0) > 0;
  }

  private revokeCurrentPhotoPreview(): void {
    const preview = this.currentPhotoPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
      this.currentPhotoPreview.set(null);
    }
  }

  getColorStatusDot(): string {
    const latestPhoto = this.photoTimeline().at(-1);
    if (latestPhoto) {
      switch (latestPhoto.healthStatus) {
        case 'healthy':
        case 'recovering':
          return 'healthy';
        case 'stable':
          return 'white';
        case 'mild_stress':
        case 'worsening':
          return 'amber';
        case 'critical':
          return 'alert';
        default:
          return 'white';
      }
    }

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

  completeTask(task: CalendarioItemDto): void {
    if (task.status !== 'pending' || this.taskPendingId()) return;
    if (task.actionType !== 'water' && task.actionType !== 'diagnosis') return;
    
    // Marcado optimista e instantáneo en el calendario para que cambie sin recargar
    this.localCompletedTaskIds.update((set) => new Set(set).add(task.id));
    this.taskError.set(false);
    this.taskPendingId.set(task.id);
    const plantId = this.plantaActual().id;

    // Función unificada para actualizar tanto el store como la ficha
    const onSuccess = () => {
      this.notificationStore.loadNotifications(); // Refresca las notificaciones de arriba
      this.tasksChanged.emit();                   // Refresca el calendario y la ficha de fondo
    };

    const onError = () => {
      this.taskError.set(true);
      this.taskPendingId.set(null);
    };

    const onFinalize = () => {
      this.taskPendingId.set(null);
    };

    if (task.actionType === 'water') {
      this.plantCareApi
        .recordWatering(plantId, { taskId: task.id, watered: true })
        .pipe(finalize(onFinalize))
        .subscribe({
          next: () => onSuccess(),
          error: onError,
        });
      return;
    }

    this.plantCareApi
      .completeDiagnosisTask(plantId, task.id)
      .pipe(finalize(onFinalize))
      .subscribe({
        next: () => onSuccess(),
        error: onError,
      });
  }

  // Busca la tarea pendiente usando el sourceId real de la notificación.
  getTaskForNotification(sourceId: string): CalendarioItemDto | undefined {
    return this.plantaActual().calendario.find((t) => t.id === sourceId);
  }

  calendarTaskLabel(task: CalendarioItemDto): string {
    if (task.actionType === 'water') return 'Riego';
    if (task.actionType === 'diagnosis') return 'Diagnóstico';
    return task.tarea;
  }
}