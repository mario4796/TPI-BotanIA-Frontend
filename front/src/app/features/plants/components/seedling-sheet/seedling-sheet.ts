import { Component, computed, input, output } from '@angular/core';
import { SeedlingSheetData } from '../../models/plant.model';

export type Plantin = SeedlingSheetData;
export type { SeedlingSheetData };

@Component({
  selector: 'app-seedling-sheet',
  standalone: true,
  templateUrl: './seedling-sheet.html',
  styleUrl: './seedling-sheet.css',
})
export class SeedlingSheet {
  // Inputs de datos
  readonly seedlingInput = input.required<SeedlingSheetData>();

  // Inputs de estado (para deshabilitar botones mientras carga)
  readonly isTransplanting = input(false);
  readonly isUploadingPhoto = input(false);

  // Outputs (Eventos que escucha el componente padre)
  readonly transplanted = output<void>();
  readonly photoSelected = output<File>(); // Le pasamos el archivo físico al padre para que lo suba a Cloudinary

  // Alias computado para usar 'plant' directamente en el HTML y mantenerlo limpio
  readonly plant = computed(() => this.seedlingInput());

  private readonly acclimationStages = ['cotyledons', 'true_leaves', 'hardened_stem'] as const;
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
  readonly acclimationStageIndex = computed(() =>
    this.acclimationStages.indexOf(this.plant().acclimationStage),
  );

  // --- Cálculos (Computeds) ---
  readonly daysSinceSprout = computed(() => {
    const sproutDate = new Date(this.plant().sproutDate);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - sproutDate.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  });

  readonly isMoistureOptimal = computed(() => {
    const moisture = this.plant().moisture;
    if (moisture === null) return false;
    // Rango estricto para plantines
    return moisture >= 50 && moisture <= 65;
  });
  readonly moistureProgress = computed(() => {
    const moisture = this.plant().moisture;
    return moisture === null ? 0 : Math.max(0, Math.min(moisture, 100));
  });

  stageStatus(stageIndex: number): 'completed' | 'active' | 'future' {
    if (this.acclimationStageIndex() > stageIndex) return 'completed';
    if (this.acclimationStageIndex() === stageIndex) return 'active';
    return 'future';
  }

  // --- Métodos (Acciones del usuario) ---

  /**
   * Abre el selector de archivos del sistema operativo dinámicamente.
   * Evita tener que meter un <input type="file" hidden> en el HTML.
   */
  onUploadPhotoClick(): void {
    if (this.isUploadingPhoto()) return;

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/jpeg, image/png, image/webp';

    fileInput.onchange = (event: Event) => {
      const target = event.target as HTMLInputElement;
      if (target.files && target.files.length > 0) {
        const selectedFile = target.files[0];
        // Emitimos el archivo al padre para que gestione la subida
        this.photoSelected.emit(selectedFile);
      }
    };

    fileInput.click();
  }

  registrarTrasplante(): void {
    if (this.isTransplanting()) return;
    this.transplanted.emit();
  }
}

export { SeedlingSheet as FichaPlantin };
