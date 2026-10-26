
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
import { PlantComparisonDiagnosis, PlantSheetData, CalendarioItemDto } from '../../models/plant.model';
import { PlantApiService, PlantPhotoTimelineEntry } from '../../services/plant-api.service';
import { NotificationStore } from '../../../notifications/services/notification.store';


export type PlantaFicha = PlantSheetData;
export type { PlantSheetData };

@Component({
  selector: 'app-plant-sheet',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink],
  templateUrl: './plant-sheet.html',
  styleUrl: './plant-sheet.css',
})
export class PlantSheet implements OnDestroy, OnInit {
  private readonly plantApi = inject(PlantApiService);
  readonly plantaActual = input.required<PlantSheetData>();
  readonly tasksChanged = output<void>();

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

  private revokeCurrentPhotoPreview(): void {
    const preview = this.currentPhotoPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
      this.currentPhotoPreview.set(null);
    }
  }

  readonly notificationStore = inject(NotificationStore); // Inyectamos el store

  // Computamos automáticamente solo las notificaciones activas para esta planta
  readonly cuidadosDiarios = computed(() => {
    const currentPlantId = this.plantaActual().id;
    return this.notificationStore.notifications().filter(n => n.targetId === currentPlantId);
  });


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

  // Método para completar la tarea desde la ficha
  completarCuidado(id: string): void {
    this.notificationStore.markAsResolved(id);
  }

  createTask(): void {
    const title = this.taskTitle().trim();
    const dueAt = new Date(this.taskDueAt());
    if (!title || !this.taskDueAt() || Number.isNaN(dueAt.getTime()) || this.creatingTask()) return;

    this.creatingTask.set(true);
    this.taskError.set(false);
    this.plantApi
      .createPlantTask(this.plantaActual().id, {
        actionType: this.taskActionType(),
        title,
        instructions: this.taskInstructions().trim() || undefined,
        dueAt: dueAt.toISOString(),
      })
      .pipe(finalize(() => this.creatingTask.set(false)))
      .subscribe({
        next: () => {
          this.taskTitle.set('');
          this.taskInstructions.set('');
          this.taskDueAt.set('');
          this.tasksChanged.emit();
        },
        error: () => this.taskError.set(true),
      });
  }

  completeTask(task: CalendarioItemDto): void {
    if (task.status !== 'pending' || this.taskPendingId()) return;
    if (task.actionType !== 'water' && task.actionType !== 'diagnosis') return;

    this.taskError.set(false);
    this.taskPendingId.set(task.id);

    const plantId = this.plantaActual().id;
    const onSuccess = () => this.tasksChanged.emit();
    const onError = () => this.taskError.set(true);
    const onFinalize = () => this.taskPendingId.set(null);

    if (task.actionType === 'water') {
      this.plantApi
        .recordWatering(plantId, { taskId: task.id, watered: true })
        .pipe(finalize(onFinalize))
        .subscribe({
          next: () => {
            this.notificationStore.loadNotifications();
            onSuccess();
          },
          error: onError,
        });
      return;
    }

    this.plantApi
      .completeDiagnosisTask(plantId, task.id)
      .pipe(finalize(onFinalize))
      .subscribe({
        next: () => {
          this.notificationStore.loadNotifications();
          onSuccess();
        },
        error: onError,
      });
  }
}