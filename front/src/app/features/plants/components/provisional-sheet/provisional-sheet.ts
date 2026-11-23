import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { PlantIdentificationResponse } from '../../models/plant-identification.model';

@Component({
  imports: [],
  selector: 'app-provisional-sheet',
  styleUrl: './provisional-sheet.css',
  templateUrl: './provisional-sheet.html',
})
export class ProvisionalSheet implements OnChanges {
  @Input() analysisResult: PlantIdentificationResponse | null = null;
  @Input() photoPreview: string | null = null;
  @Input() analysisDurationSeconds: number | null = null;
  @Input() plantName = '';
  @Input() scientificName = '';
  @Input() isAnalyzing = false;
  @Input() isCompletingWithAi = false;
  @Input() showCompleteWithAi = false;
  @Input() wasRegenerated = false;
  @Input() analysisError: string | null = null;
  @Input() stepNumber = 3;
  @Output() continuar = new EventEmitter<void>();
  @Output() resultChanged = new EventEmitter<PlantIdentificationResponse>();
  @Input() requiresSpeciesConfirmation = false;
  @Input() speciesConfirmed = false;
  @Output() speciesConfirmedChange = new EventEmitter<boolean>();
  @Output() requestBetterPhoto = new EventEmitter<void>();
  @Output() nameChanged = new EventEmitter<string>();
  @Output() regenerate = new EventEmitter<string>();
  @Output() completeWithAi = new EventEmitter<void>();

  private draftResult: PlantIdentificationResponse | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['analysisResult'] ||
      changes['plantName'] ||
      changes['scientificName']
    ) {
      this.draftResult = this.analysisResult;
    }
  }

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

  onCompleteWithAi(): void {
    this.completeWithAi.emit();
  }

  updatePlantName(event: Event): void {
    this.updateResult((result) => ({
      ...result,
      planta: (event.target as HTMLInputElement).value,
    }));
  }

  updateScientificName(event: Event): void {
    this.updateResult((result) => ({
      ...result,
      fichaPlanta: {
        ...result.fichaPlanta,
        nombreCientifico: (event.target as HTMLInputElement).value || null,
      },
    }));
  }

  updateCareField(
    event: Event,
    field:
      | 'tipoPlanta'
      | 'luzRecomendada'
      | 'humedadSueloRecomendada'
      | 'temperaturaAmbienteRecomendada'
      | 'humedadAmbienteRecomendada'
      | 'sustratoRecomendado'
      | 'criterioRiego',
  ): void {
    const value = (event.target as HTMLInputElement).value;
    this.updateResult((result) => ({
      ...result,
      fichaPlanta: {
        ...result.fichaPlanta,
        [field]: value || null,
      },
    }));
  }

  updateWaterDemand(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as PlantIdentificationResponse['fichaPlanta']['demandaAgua'];
    this.updateResult((result) => ({
      ...result,
      fichaPlanta: { ...result.fichaPlanta, demandaAgua: value },
    }));
  }

  updateWarnings(event: Event): void {
    const advertencias = (event.target as HTMLTextAreaElement).value
      .split('\n')
      .map((warning) => warning.trim())
      .filter(Boolean);
    this.updateResult((result) => ({ ...result, advertencias }));
  }

  onSpeciesConfirmationChange(event: Event): void {
    this.speciesConfirmedChange.emit((event.target as HTMLInputElement).checked);
  }

  onRequestBetterPhoto(): void {
    this.requestBetterPhoto.emit();
  }

  private updateResult(
    update: (result: PlantIdentificationResponse) => PlantIdentificationResponse,
  ): void {
    const current: PlantIdentificationResponse = this.draftResult ?? this.analysisResult ?? {
      planta: this.plantName || null,
      confianza: 'alta',
      advertencias: [],
      habito: null,
      diagnosticoVisual: null,
      fichaPlanta: {
        nombreCientifico: this.scientificName || null,
        tipoPlanta: null,
        demandaAgua: 'media',
        luzRecomendada: null,
        humedadSueloRecomendada: null,
        temperaturaAmbienteRecomendada: null,
        humedadAmbienteRecomendada: null,
        sustratoRecomendado: null,
        criterioRiego: null,
      },
    };
    const next = update(current);
    this.draftResult = next;
    this.resultChanged.emit(next);
  }
}

export { ProvisionalSheet as FichaProvisoria };
