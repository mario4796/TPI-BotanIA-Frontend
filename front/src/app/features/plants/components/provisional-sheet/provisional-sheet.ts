import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PlantIdentificationResponse } from '../../models/plant-identification.model';

@Component({
  imports: [],
  selector: 'app-provisional-sheet',
  styleUrl: './provisional-sheet.css',
  templateUrl: './provisional-sheet.html',
})
export class ProvisionalSheet {
  @Input() analysisResult: PlantIdentificationResponse | null = null;
  @Input() photoPreview: string | null = null;
  @Input() analysisDurationSeconds: number | null = null;
  @Input() plantName = '';
  @Input() isAnalyzing = false;
  @Input() wasRegenerated = false;
  @Input() analysisError: string | null = null;
  @Input() stepNumber = 3;
  @Output() continuar = new EventEmitter<void>();
  @Output() nameChanged = new EventEmitter<string>();
  @Output() regenerate = new EventEmitter<string>();

  get formattedAnalysisDuration(): string {
    if (this.analysisDurationSeconds === null || Number.isNaN(this.analysisDurationSeconds)) {
      return '';
    }

    const rounded = this.analysisDurationSeconds % 1 === 0
      ? this.analysisDurationSeconds.toFixed(0)
      : this.analysisDurationSeconds.toFixed(1);

    return `${rounded} s`;
  }

  onContinuar(): void {
    this.continuar.emit();
  }

  onNameInput(event: Event): void {
    this.nameChanged.emit((event.target as HTMLInputElement).value);
  }

  onRegenerate(): void {
    this.regenerate.emit(this.plantName);
  }
}

export { ProvisionalSheet as FichaProvisoria };
