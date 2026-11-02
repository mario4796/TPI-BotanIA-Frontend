
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { AnalysisLoadingModal } from '../../components/analysis-loading-modal/analysis-loading-modal';
import { PlantIdentificationResponse } from '../../models/plant-identification.model';
import { PlantIdentificationService } from '../../services/plant-identification.service';
import { InterestApiService } from '../../services/interest-api.service';
import { PageTransitionService } from '../../../../utils/animations/page-transition.service';

@Component({
  selector: 'app-recreational-diagnosis',
  imports: [RouterLink, AnalysisLoadingModal],
  templateUrl: './recreational-diagnosis.html',
  styleUrl: './recreational-diagnosis.css',
})
export class RecreationalDiagnosis implements OnDestroy {
  private static readonly maxPhotoSizeBytes = 12 * 1024 * 1024;

  private readonly plantIdentificationService = inject(
    PlantIdentificationService,
  );
  private readonly interestApiService = inject(InterestApiService);

  private readonly pageTransitionService = inject(PageTransitionService);

  @ViewChild('videoElement')
  videoElement?: ElementRef<HTMLVideoElement>;

  readonly isDragging = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly analysisResult = signal<PlantIdentificationResponse | null>(null);
  readonly analyzing = signal(false);
  readonly analysisError = signal<string | null>(null);
  readonly analysisElapsedSeconds = signal(0);
  readonly analysisDurationSeconds = signal<number | null>(null);
  readonly savingInterest = signal(false);
  readonly interestSaved = signal(false);
  readonly interestSaveError = signal<string | null>(null);

  displayPlantName(name: string | null): string {
    return name?.replace(/\s*\(posiblemente\)\s*$/i, '').trim() || 'Planta no identificada';
  }

  // Estado de la cámara integrada.
  readonly activeCamera = signal(false);

  private mediaStream: MediaStream | null = null;
  private analysisStartedAt: number | null = null;
  private analysisTimer: ReturnType<typeof setInterval> | null = null;
  private analysisSubscription?: Subscription;

  ngOnDestroy(): void {
    this.analysisSubscription?.unsubscribe();
    this.stopAnalysisTimer();
    this.stopCamera();
    this.pageTransitionService.destroy();
  }

  // --- CÁMARA INTERNA PARA MOBILE ---

  async startCamera(): Promise<void> {
    this.analysisError.set(null);
    this.activeCamera.set(true);

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setTimeout(() => {
        if (this.videoElement?.nativeElement) {
          this.videoElement.nativeElement.srcObject = this.mediaStream;
        }
      }, 100);
    } catch (err) {
      console.error('No se pudo acceder a la cámara:', err);

      this.activeCamera.set(false);
      this.analysisError.set(
        'No se pudo acceder a la cámara del dispositivo. Verificá los permisos.',
      );
    }
  }

  stopCamera(): void {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    this.activeCamera.set(false);
  }

  capturePhoto(): void {
    const video = this.videoElement?.nativeElement;

    if (!video) {
      return;
    }

    const canvas = document.createElement('canvas');

    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    this.stopCamera();

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          this.analysisError.set('No se pudo capturar la imagen.');
          return;
        }

        const capturedFile = new File(
          [blob],
          `plant-capture-${Date.now()}.jpg`,
          {
            type: 'image/jpeg',
            lastModified: Date.now(),
          },
        );

        this.loadFile(capturedFile);
      },
      'image/jpeg',
      0.75,
    );
  }

  // --- MÉTODOS DE ARCHIVO ---

  clearSelectedFile(event: Event, input?: HTMLInputElement): void {
    event.stopPropagation();
    event.preventDefault();

    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.analysisError.set(null);

    if (input) {
      input.value = '';

      const isMobile = window.innerWidth <= 780;

      if (!isMobile) {
        input.click();
      }
    }
  }

  onDropzoneClick(event: Event, input: HTMLInputElement): void {
    if (this.previewUrl() || this.activeCamera()) {
      return;
    }

    input.click();
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);

    if (event.dataTransfer?.files?.[0]) {
      this.loadFile(event.dataTransfer.files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;

    if (input.files?.[0]) {
      this.loadFile(input.files[0]);
    }
  }

  onDropzoneKeydown(
    event: KeyboardEvent,
    input: HTMLInputElement,
  ): void {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();

    if (!this.previewUrl() && !this.activeCamera()) {
      input.click();
    }
  }

  loadFile(file: File): void {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.analysisError.set('El formato debe ser JPG, PNG o WEBP.');
      return;
    }

    if (file.size > RecreationalDiagnosis.maxPhotoSizeBytes) {
      this.analysisError.set('La imagen no puede superar los 12 MB.');
      return;
    }

    this.selectedFile.set(file);
    this.analysisResult.set(null);
    this.analysisError.set(null);

    const reader = new FileReader();

    reader.onload = () => {
      this.previewUrl.set(reader.result as string);
    };

    reader.readAsDataURL(file);
  }

  // --- ANÁLISIS ---

  analyze(): void {
    const photo = this.selectedFile();

    if (!photo || this.analyzing()) {
      return;
    }

    this.analyzing.set(true);
    this.analysisError.set(null);
    this.analysisDurationSeconds.set(null);
    this.analysisElapsedSeconds.set(0);

    const startedAt = performance.now();
    this.analysisStartedAt = startedAt;

    this.analysisTimer = setInterval(() => {
      if (this.analysisStartedAt !== null) {
        this.analysisElapsedSeconds.set(
          Math.floor((performance.now() - this.analysisStartedAt) / 1000),
        );
      }
    }, 1000);

    this.analysisSubscription = this.plantIdentificationService
      .analyze(photo)
      .subscribe({
        next: (result) => {
          this.analysisSubscription = undefined;

          this.analysisDurationSeconds.set(
            Number(((performance.now() - startedAt) / 1000).toFixed(1)),
          );

          this.stopAnalysisTimer();
          this.analyzing.set(false);

          // Animamos la salida de la pantalla de carga y entrada del resultado.
          this.pageTransitionService.transition({
            outgoingSelector: '.workspace-grid',
            incomingSelector: '.result-card',
            direction: 'forward',
            onSwitch: () => {
              this.analysisResult.set(result);
            },
          });
        },

        error: (error: unknown) => {
          this.analysisSubscription = undefined;
          this.stopAnalysisTimer();
          this.analyzing.set(false);

          this.analysisError.set(
            error instanceof HttpErrorResponse
              ? error.error?.detail ??
                  error.error?.title ??
                  'No se pudo completar el análisis. Probá nuevamente.'
              : 'No se pudo completar el análisis. Probá nuevamente.',
          );
        },
      });
  }

  cancelAnalysis(): void {
    this.analysisSubscription?.unsubscribe();
    this.analysisSubscription = undefined;

    this.stopAnalysisTimer();
    this.analyzing.set(false);
    this.analysisElapsedSeconds.set(0);
  }

  addToInterests(): void {
    const result = this.analysisResult();
    if (!result || this.savingInterest() || this.interestSaved()) {
      return;
    }

    this.savingInterest.set(true);
    this.interestSaveError.set(null);
    this.interestApiService.create(result, this.selectedFile()).subscribe({
      next: () => {
        this.savingInterest.set(false);
        this.interestSaved.set(true);
      },
      error: (error: unknown) => {
        this.savingInterest.set(false);
        this.interestSaveError.set(
          error instanceof HttpErrorResponse
            ? error.error?.detail ?? error.error?.title ?? 'No se pudo guardar la planta.'
            : 'No se pudo guardar la planta.',
        );
      },
    });
  }

  reset(): void {
    // Si no estamos viendo el resultado, reiniciamos directamente.
    if (!this.analysisResult()) {
      this.resetState();
      return;
    }

    // El resultado sale a la derecha y vuelve a entrar el formulario desde la izquierda.
    this.pageTransitionService.transition({
      outgoingSelector: '.result-card',
      incomingSelector: '.workspace-grid',
      direction: 'backward',
      onSwitch: () => {
        this.resetState();
      },
    });
  }

  private resetState(): void {
    this.analysisSubscription?.unsubscribe();
    this.analysisSubscription = undefined;

    this.stopAnalysisTimer();

    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.analysisResult.set(null);
    this.analyzing.set(false);
    this.analysisError.set(null);
    this.analysisElapsedSeconds.set(0);
    this.analysisDurationSeconds.set(null);
    this.savingInterest.set(false);
    this.interestSaved.set(false);
    this.interestSaveError.set(null);
  }

  get formattedAnalysisDuration(): string {
    const duration = this.analysisDurationSeconds();

    if (duration === null || Number.isNaN(duration)) {
      return '';
    }

    const formatted =
      duration % 1 === 0 ? duration.toFixed(0) : duration.toFixed(1);

    return `${formatted} s`;
  }

  private stopAnalysisTimer(): void {
    if (this.analysisTimer !== null) {
      clearInterval(this.analysisTimer);
      this.analysisTimer = null;
    }

    this.analysisStartedAt = null;
  }
}
