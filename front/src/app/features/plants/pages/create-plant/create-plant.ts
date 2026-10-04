import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { StepperModule } from '@openng/optimus-ui/stepper';
import { ProvisionalSheet } from '../../components/provisional-sheet/provisional-sheet';

type RegisterType = 'plant' | 'seed' | null;
type IdentificationMethod = 'ai' | 'manual' | null;
type Environment = 'indoor' | 'outdoor' | 'covered' | null;

@Component({
  selector: 'app-create-plant',
  imports: [FormsModule, RouterLink, StepperModule, ProvisionalSheet],
  templateUrl: './create-plant.html',
  styleUrls: [
    './create-plant.css',
    './create-plant-review.css',
    './create-plant-light.css',
    './create-plant-responsive.css',
  ],
})
export class CreatePlant {
  readonly activeStep = signal(1);
  readonly registerType = signal<RegisterType>(null);
  readonly revision = signal(null);
  readonly identificationMethod = signal<IdentificationMethod>(null);
  readonly environment = signal<Environment>(null);
  readonly created = signal(false);

  // Estados para Drag & Drop e IA
  readonly isDragging = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);

  commonName = '';
  scientificName = '';
  customName = '';
  room = '';
  location = 'Living / Luz indirecta';
  cultivation = 'Maceta';
  light = 'Luz indirecta';
  date = '';
  quantity = 1;
  notes = '';
  aiPhotoName = '';

  readonly locationOptions = [
    'Living / Luz indirecta',
    'Balcón / Sol pleno',
    'Dormitorio / Luz media',
    'Jardín / Exterior',
    'Cocina / Ventana este',
    'Galería / Sombra exterior',
  ];

  readonly typeLabel = computed(() => (this.registerType() === 'seed' ? 'Semilla' : 'Planta'));
  readonly methodLabel = computed(() =>
    this.registerType() === 'seed'
      ? 'Selección manual'
      : this.identificationMethod() === 'ai'
        ? 'Identificación con IA'
        : 'Carga manual',
  );

  readonly environmentLabel = computed(() => {
    const labels: Record<Exclude<Environment, null>, string> = {
      indoor: 'Interior',
      outdoor: 'Exterior',
      covered: 'Semicubierto',
    };
    return this.environment() ? labels[this.environment()!] : 'Sin seleccionar';
  });

  // --- NUEVO: CONFIGURACIÓN DINÁMICA DE PASOS ---
  readonly stepConfig = computed(() => {
    const type = this.registerType();
    const isSeed = type === 'seed';

    return {
      list: [
        { id: 'type', label: 'Tipo', value: 1, disabled: false },
        { id: 'ident', label: 'Identificación', value: 2, disabled: !type },
        // Agregamos Revisión solo si no es semilla
        ...(isSeed
          ? []
          : [{ id: 'review', label: 'Revisión', value: 3, disabled: !this.revision() }]),
        {
          id: 'env',
          label: 'Entorno',
          value: isSeed ? 3 : 4,
          disabled: !this.identificationMethod(),
        },
        { id: 'conf', label: 'Confirmación', value: isSeed ? 4 : 5, disabled: !this.environment() },
      ],
      values: {
        type: 1,
        ident: 2,
        review: 3,
        env: isSeed ? 3 : 4,
        conf: isSeed ? 4 : 5,
      },
    };
  });

  chooseType(type: Exclude<RegisterType, null>): void {
    this.registerType.set(type);
    // Reiniciamos el método si cambia el tipo
    this.identificationMethod.set(null);
  }

  startRegistration(type: Exclude<RegisterType, null>): void {
    this.chooseType(type);
    this.goTo(this.stepConfig().values.ident); // Navega inteligente al paso 2
  }

  goTo(step: number): void {
    this.activeStep.set(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- Lógica de Manejo de Archivos (Drag & Drop) ---
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  handleFile(file: File): void {
    if (!file.type.startsWith('image/')) {
      return;
    }
    this.selectedFile.set(file);
    this.aiPhotoName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      this.previewUrl.set(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  clearFile(event: Event): void {
    event.stopPropagation();
    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.aiPhotoName = '';
  }

  // --- Transiciones ---
  onAnalyzeWithAi(): void {
    this.identificationMethod.set('ai');
    // Simulamos un resultado si no había un nombre previo
    if (this.selectedFile()?.name && !this.commonName) {
      this.commonName = '';
      this.scientificName = 'Monstera deliciosa';
    }
    this.goTo(this.stepConfig().values.review); // IA siempre es planta, va a revisión
  }

  onCompleteManual(): void {
    this.identificationMethod.set('manual');
    // Sincronizamos la ubicación inicial con el ambiente (room) si aún no se definió
    if (this.location && !this.room) {
      this.room = this.location;
    }
    // Lógica dinámica: Semilla va a Entorno, Planta va a Revisión
    this.goTo(
      this.registerType() === 'seed'
        ? this.stepConfig().values.env
        : this.stepConfig().values.review,
    );
  }

  createMockRecord(): void {
    this.created.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  reset(): void {
    this.activeStep.set(1);
    this.registerType.set(null);
    this.identificationMethod.set(null);
    this.environment.set(null);
    this.created.set(false);
    this.commonName = '';
    this.scientificName = '';
    this.customName = '';
    this.room = '';
    this.location = 'Living / Luz indirecta';
    this.cultivation = 'Maceta';
    this.light = 'Luz indirecta';
    this.date = '';
    this.quantity = 1;
    this.notes = '';
    this.aiPhotoName = '';
    this.selectedFile.set(null);
    this.previewUrl.set(null);
  }
}
