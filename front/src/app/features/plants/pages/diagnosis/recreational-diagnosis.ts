import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecreationalDiagnosisResult } from '../../plant.model';
import { PlantService } from '../../plant.service';

@Component({
  selector: 'app-recreational-diagnosis',
  imports: [RouterLink],
  templateUrl: './recreational-diagnosis.html',
  styleUrl: './recreational-diagnosis.css',
})
export class RecreationalDiagnosis {
  private readonly plantService = inject(PlantService);

  readonly isDragging = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly simulatedResult = signal<RecreationalDiagnosisResult | null>(null);
  readonly analyzing = signal(false);
  readonly analysisError = signal(false);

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
    if (!file.type.startsWith('image/')) return;
    this.selectedFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.previewUrl.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  simulateAnalysis(): void {
    this.analyzing.set(true);
    this.analysisError.set(false);
    this.plantService.getRecreationalDiagnosis().subscribe({
      next: (result) => {
        this.simulatedResult.set(result);
        this.analyzing.set(false);
      },
      error: () => {
        this.analyzing.set(false);
        this.analysisError.set(true);
      },
    });
  }

  reset(): void {
    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.simulatedResult.set(null);
    this.analyzing.set(false);
    this.analysisError.set(false);
  }
}
