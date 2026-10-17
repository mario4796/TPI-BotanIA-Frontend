import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AnalysisLoadingModal } from '../../components/analysis-loading-modal/analysis-loading-modal';
import { PlantIdentificationResponse } from '../../models/plant-identification.model';
import { PlantIdentificationService } from '../../services/plant-identification.service';

@Component({
  selector: 'app-recreational-diagnosis',
  imports: [RouterLink, AnalysisLoadingModal],
  templateUrl: './recreational-diagnosis.html',
  styleUrl: './recreational-diagnosis.css',
})
export class RecreationalDiagnosis implements OnDestroy {
  private static readonly maxPhotoSizeBytes = 12 * 1024 * 1024;
  private readonly plantIdentificationService = inject(PlantIdentificationService);

  readonly isDragging = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly analysisResult = signal<PlantIdentificationResponse | null>(null);
  readonly analyzing = signal(false);
  readonly analysisError = signal<string | null>(null);
  readonly analysisElapsedSeconds = signal(0);
  readonly analysisDurationSeconds = signal<number | null>(null);

  private analysisStartedAt: number | null = null;
  private analysisTimer: ReturnType<typeof setInterval> | null = null;
  private analysisSubscription?: Subscription;

  ngOnDestroy(): void {
    this.analysisSubscription?.unsubscribe();
    this.stopAnalysisTimer();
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

  onDropzoneKeydown(event: KeyboardEvent, input: HTMLInputElement): void {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    input.click();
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
    reader.onload = () => this.previewUrl.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  analyze(): void {
    const photo = this.selectedFile();
    if (!photo || this.analyzing()) return;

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

    this.analysisSubscription = this.plantIdentificationService.analyze(photo).subscribe({
      next: (result) => {
        this.analysisSubscription = undefined;
        this.analysisDurationSeconds.set(
          Number(((performance.now() - startedAt) / 1000).toFixed(1)),
        );
        this.stopAnalysisTimer();
        this.analysisResult.set(result);
        this.analyzing.set(false);
      },
      error: (error: unknown) => {
        this.analysisSubscription = undefined;
        this.stopAnalysisTimer();
        this.analyzing.set(false);
        this.analysisError.set(
          error instanceof HttpErrorResponse
            ? error.error?.detail ?? error.error?.title ?? 'No se pudo completar el análisis. Probá nuevamente.'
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

  reset(): void {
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
  }

  get formattedAnalysisDuration(): string {
    const duration = this.analysisDurationSeconds();
    if (duration === null || Number.isNaN(duration)) {
      return '';
    }

    const formatted = duration % 1 === 0 ? duration.toFixed(0) : duration.toFixed(1);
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
