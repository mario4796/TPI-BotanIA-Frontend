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
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { EvaluationContextSummary } from '../evaluation-context-summary/evaluation-context-summary';
import { EvaluationFeedbackForm } from '../evaluation-feedback-form/evaluation-feedback-form';
import { OutbreakAlertBanner } from '../outbreak-alert-banner/outbreak-alert-banner';
import {
  photoHealthLabel as formatPhotoHealthLabel,
  photoHealthTone,
} from '../../models/plant-photo-labels';
import { ActiveOutbreak } from '../../models/outbreak.model';
import {
  PlantComparisonDiagnosis,
  PlantSheetData,
  CalendarioItemDto,
} from '../../models/plant.model';
import { OutbreakApiService } from '../../services/outbreak-api.service';
import { PlantCareApiService } from '../../services/plant-care-api.service';
import {
  PlantDiagnosisApiService,
  PlantPhotoTimelineEntry,
} from '../../services/plant-diagnosis-api.service';
import { LocationContextStore } from '../../../locations/services/location-context.store';
import { NotificationStore } from '../../../notifications/services/notification.store';
import { ProfilePhotoButton } from '../profile-photo-button/profile-photo-button';
import { parsePlanError } from '../../../../core/plans/plan-entitlements.model';
import { PlanEntitlementsStore } from '../../../../core/plans/plan-entitlements.store';
import { PremiumNotice } from '../../../../core/plans/premium-notice/premium-notice';
import { PremiumActionService } from '../../../../layouts/actions-premium-modal/actions-premium-modal';

export type PlantaFicha = PlantSheetData;
export type { PlantSheetData };

@Component({
  selector: 'app-plant-sheet',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    EvaluationContextSummary,
    EvaluationFeedbackForm,
    OutbreakAlertBanner,
    ProfilePhotoButton,
    PremiumNotice,
  ],
  templateUrl: './plant-sheet.html',
  styleUrl: './plant-sheet.css',
})
export class PlantSheet implements OnDestroy, OnInit {
  private readonly plantApi = inject(PlantDiagnosisApiService);
  private readonly plantCareApi = inject(PlantCareApiService);
  private readonly outbreakApi = inject(OutbreakApiService, { optional: true });
  private readonly locationContext = inject(LocationContextStore, { optional: true });
  private readonly planEntitlements = inject(PlanEntitlementsStore, { optional: true });
  private readonly premiumAction = inject(PremiumActionService);

  readonly plantaActual = input.required<PlantSheetData>();
  readonly isUploadingPhoto = input(false);
  readonly photoUploadError = input(false);
  readonly photoSelected = output<File>();
  readonly archiving = input(false);
  readonly archiveError = input(false);
  readonly tasksChanged = output<void>();
  readonly archiveRequested = output<void>();

  readonly diagnosis = signal<PlantComparisonDiagnosis | null>(null);
  readonly plantOutbreaks = signal<ActiveOutbreak[]>([]);
  readonly diagnosisLoading = signal(false);
  readonly diagnosisError = signal<string | null>(null);
  readonly currentPhotoPreview = signal<string | null>(null);
  readonly referencePhotoUrl = signal<string | null>(null);
  readonly currentPhotoUrl = signal<string | null>(null);
  readonly photoTimeline = signal<PlantPhotoTimelineEntry[]>([]);
  readonly photoTimelineError = signal(false);
  readonly latestEvaluation = computed(() => {
    return this.photoTimeline().reduce<PlantPhotoTimelineEntry | null>((latest, photo) => {
      if (!latest || photo.capturedAt > latest.capturedAt) {
        return photo;
      }
      return latest;
    }, null);
  });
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
  readonly isPremium = computed(() => this.planEntitlements?.isPremium() ?? false);
  readonly scanQuota = computed(() => this.planEntitlements?.healthScans() ?? null);
  readonly scanLimitReached = computed(() => {
    const quota = this.scanQuota();
    if (!quota || quota.isUnlimited) return false;
    return (
      (quota.monthlyRemaining !== null && quota.monthlyRemaining <= 0) ||
      (quota.plantRemaining !== null && quota.plantRemaining <= 0)
    );
  });
  readonly scanLimitDescription = computed(() => {
    const quota = this.scanQuota();
    if (!quota || quota.isUnlimited) return '';
    const resetDate = quota.resetsAt
      ? new Date(quota.resetsAt).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
      : 'el próximo mes';
    if (quota.monthlyRemaining !== null && quota.monthlyRemaining <= 0) {
      return `Usaste los ${quota.monthlyLimit ?? 20} escaneos de salud mensuales de tu cuenta gratuita (se renuevan el ${resetDate}). Con Plan Premium tenés escaneos ilimitados.`;
    }
    return `Esta planta alcanzó el máximo de ${quota.plantLimit ?? 4} escaneos mensuales del plan gratuito (se renuevan el ${resetDate}). Con Plan Premium tenés escaneos ilimitados.`;
  });

  // Computamos automáticamente solo las notificaciones activas para esta planta
  readonly cuidadosDiarios = computed(() => {
    const currentPlantId = this.plantaActual().id;
    const scheduledTaskIds = new Set(this.tareasDiarias().map((task) => task.id));
    let weatherShown = false;

    return this.notificationStore.notifications().filter((notification) => {
      if (notification.targetId !== currentPlantId) return false;
      if (notification.sourceType === 'task' && scheduledTaskIds.has(notification.sourceId)) {
        return false;
      }
      if (notification.sourceType !== 'weather') return true;
      if (weatherShown) return false;
      weatherShown = true;
      return true;
    });
  });

  readonly tareasDiarias = computed(() =>
    this.calendarioList().filter(
      (task) =>
        task.status === 'pending' &&
        (task.actionType === 'care' || task.actionType === 'water'),
    ),
  );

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
    this.refreshPlantOutbreaks();
    this.planEntitlements?.refresh(this.plantaActual().id);
  }

  ngOnDestroy(): void {
    this.revokeCurrentPhotoPreview();
  }

  onRedoDiagnosisClick(fileInput: HTMLInputElement): void {
    if (!this.isPremium() && this.scanLimitReached()) {
      this.openDiagnosticsLimitModal();
      return;
    }

    if (this.prefersDeviceCamera()) {
      fileInput.setAttribute('capture', 'environment');
    } else {
      fileInput.removeAttribute('capture');
    }
    fileInput.click();
  }

  private prefersDeviceCamera(): boolean {
    return window.matchMedia?.('(pointer: coarse)').matches ?? false;
  }

  private openDiagnosticsLimitModal(): void {
    const quota = this.scanQuota();
    const isMonthlyLimit =
      quota?.monthlyRemaining !== null &&
      quota?.monthlyRemaining !== undefined &&
      quota.monthlyRemaining <= 0;

    if (isMonthlyLimit) {
      const monthlyLimit = quota?.monthlyLimit ?? 20;
      const monthlyUsed = Math.max(0, monthlyLimit - (quota?.monthlyRemaining ?? 0));
      this.premiumAction.open({
        action: 'diagnostics',
        currentLabel: 'Diagnósticos mensuales usados',
        currentValue: `${monthlyUsed} de ${monthlyLimit}`,
      });
      return;
    }

    const plantLimit = quota?.plantLimit ?? 4;
    const plantUsed = Math.max(0, plantLimit - (quota?.plantRemaining ?? 0));
    this.premiumAction.open({
      action: 'diagnostics',
      currentLabel: 'Diagnósticos usados en esta planta',
      currentValue: `${plantUsed} de ${plantLimit}`,
    });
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

    const photoType = photo.type === 'image/jpg' ? 'image/jpeg' : photo.type;
    const allowedType =
      ['image/jpeg', 'image/png', 'image/webp'].includes(photoType) ||
      (!photoType && /\.(jpe?g|png|webp)$/i.test(photo.name));
    if (!allowedType || photo.size > 12 * 1024 * 1024) {
      this.diagnosisError.set('Elegí una imagen JPG, PNG o WEBP de hasta 12 MB.');
      this.diagnosisPanelOpen.set(true);
      return;
    }

    this.currentPhotoPreview.set(URL.createObjectURL(photo));
    const latestSavedPhoto = this.latestEvaluation();
    this.referencePhotoUrl.set(latestSavedPhoto?.url ?? this.plantaActual().imagenUrl);
    this.diagnosisPanelOpen.set(true);
    this.diagnosisLoading.set(true);

    this.plantApi.diagnosePlantByPhotoComparison(this.plantaActual().id, photo).subscribe({
      next: (result) => {
        this.diagnosis.set(result);
        this.referencePhotoUrl.set(this.plantApi.getPlantPhotoUrl(result.referencePhotoStorageKey));
        this.currentPhotoUrl.set(this.plantApi.getPlantPhotoUrl(result.currentPhotoStorageKey));
        this.refreshPhotoTimeline();
        this.notificationStore.loadNotifications();
        this.refreshPlantOutbreaks();
        this.planEntitlements?.refresh(this.plantaActual().id);
        this.diagnosisLoading.set(false);
      },
      error: (error: unknown) => {
        const planError = parsePlanError(error);
        if (planError) {
          this.diagnosisError.set(planError.detail);
          this.planEntitlements?.refresh(this.plantaActual().id);
          this.diagnosisLoading.set(false);
          this.openDiagnosticsLimitModal();
          return;
        }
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

  private refreshPlantOutbreaks(): void {
    if (!this.outbreakApi) return;
    const plantId = this.plantaActual().id;
    const locationId = this.locationContext?.activeLocationId() ?? null;
    this.outbreakApi.getActiveOutbreaks(locationId).subscribe({
      next: (outbreaks) =>
        this.plantOutbreaks.set(
          outbreaks.filter((outbreak) =>
            outbreak.exposedPlants.some((exposed) => exposed.plantId === plantId),
          ),
        ),
      error: () => this.plantOutbreaks.set([]),
    });
  }

  photoHealthLabel(status: PlantPhotoTimelineEntry['healthStatus']): string {
    return formatPhotoHealthLabel(status);
  }

  currentPlantHealthLabel(): string {
    const latestPhoto = this.latestEvaluation();
    return latestPhoto
      ? this.photoHealthLabel(latestPhoto.healthStatus)
      : this.plantaActual().diagnostico.estado;
  }

  currentPlantHealthTone(): 'healthy' | 'attention' | 'critical' | 'neutral' {
    const latestPhoto = this.latestEvaluation();
    if (latestPhoto) {
      return photoHealthTone(latestPhoto.healthStatus);
    }
    switch (this.plantaActual().diagnostico.colorTema) {
      case 'lime':
        return 'healthy';
      case 'amber':
        return 'attention';
      case 'alert':
        return 'critical';
      default:
        return 'neutral';
    }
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
    const latestPhoto = this.latestEvaluation();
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
    const task =
      notification?.sourceType === 'task'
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
      this.tasksChanged.emit(); // Refresca el calendario y la ficha de fondo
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
