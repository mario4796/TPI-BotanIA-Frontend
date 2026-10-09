import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PlantIdentificationResponse } from '../../services/plant-identification.service';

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
  @Output() continuar = new EventEmitter<void>();

  onContinuar(): void {
    this.continuar.emit();
  }
}

export { ProvisionalSheet as FichaProvisoria };
