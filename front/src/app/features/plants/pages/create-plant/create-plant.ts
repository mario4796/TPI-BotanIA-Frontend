import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InputGroup } from '@openng/optimus-ui/inputgroup';
import { InputGroupAddon } from '@openng/optimus-ui/inputgroupaddon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { StepperModule } from '@openng/optimus-ui/stepper';
import { Subscription } from 'rxjs';
import { AnalysisLoadingModal } from '../../components/analysis-loading-modal/analysis-loading-modal';
import { ProvisionalSheet } from '../../components/provisional-sheet/provisional-sheet';
import { PlantIdentificationResponse } from '../../models/plant-identification.model';
import { CreatePlantRequest, CreateSeedRequest, ProvisionalPlantData } from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';
import {
  PlantIdentificationService,
} from '../../services/plant-identification.service';

type RegisterType = 'plant' | 'seed' | null;
type IdentificationMethod = 'ai' | 'manual' | null;
type Environment = 'indoor' | 'outdoor' | 'covered' | null;

@Component({
  selector: 'app-create-plant',
  imports: [
    FormsModule,
    RouterLink,
    StepperModule,
    InputGroup,
    InputGroupAddon,
    InputText,
    AnalysisLoadingModal,
    ProvisionalSheet,
  ],
  templateUrl: './create-plant.html',
  styleUrls: [
    './create-plant.css',
    './create-plant-review.css',
    './create-plant-light.css',
    './create-plant-responsive.css',
  ],
})
export class CreatePlant implements OnDestroy {
  readonly activeStep = signal(1);
  readonly registerType = signal<RegisterType>(null);
  readonly revision = signal(false);
  readonly identificationMethod = signal<IdentificationMethod>(null);
  readonly environment = signal<Environment>(null);
  readonly created = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal(false);
  readonly provisionalPlant = signal<ProvisionalPlantData | null>(null);
  readonly provisionalLoading = signal(false);
  readonly provisionalError = signal(false);

  // Estados para Drag & Drop e IA avanzados de dev
  readonly isDragging = signal(false);
  readonly isAnalyzing = signal(false);
  readonly analysisElapsedSeconds = signal(0);
  readonly analysisDurationSeconds = signal<number | null>(null);
  readonly analysisError = signal<string | null>(null);
  readonly analysisResult = signal<PlantIdentificationResponse | null>(null);
  readonly identificationHint = signal('');
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly createdId = signal<string | null>(null);

  private readonly plantService = inject(PlantService);
  private readonly plantIdentificationService = inject(PlantIdentificationService);
  private analysisStartedAt: number | null = null;
  private analysisTimer: ReturnType<typeof setInterval> | null = null;
  private analysisSubscription?: Subscription;

  commonName = '';
  scientificName = '';
  customName = '';
  room = '';
  location = 'Living / Luz indirecta';

  // Signals para luz y cultivo
  readonly light = signal('Luz indirecta');
  readonly cultivation = signal('Maceta');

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

  // --- FILTROS DE VISIBILIDAD DE LUZ ---
  readonly showShadowOption = computed(() => {
    const c = this.cultivation().toLowerCase();
    return !c.includes('almácigo') && !c.includes('tierra');
  });

  readonly showIndirectOption = computed(() => {
    const c = this.cultivation().toLowerCase();
    return !c.includes('tierra');
  });

  // --- SELECCIÓN DE CULTIVO CON VALIDACIÓN AUTOMÁTICA DE LUZ ---
  selectCultivation(type: string): void {
    this.cultivation.set(type);

    if ((type === 'Almácigo' || type === 'Tierra directa') && this.light() === 'Sombra') {
      this.light.set('Luz indirecta');
    }
    if (type === 'Tierra directa' && this.light() === 'Luz indirecta') {
      this.light.set('Sol parcial');
    }
  }

  // --- ILUSTRACIÓN DINÁMICA POR TIPO DE CULTIVO ---
  readonly environmentIllustration = computed(() => {
    const c = this.cultivation().toLowerCase();

    if (c.includes('almácigo')) {
      return {
        img: '/plants/planta-almacigo.jpg',
        title: 'Bandeja de Almácigo',
        desc: 'Espacio protegido y cálido para la germinación inicial de semillas.',
      };
    }

    if (c.includes('tierra')) {
      return {
        img: '/plants/planta-tierra-directa.jpg',
        title: 'Cultivo en Tierra Directa',
        desc: 'Suelo abierto a la intemperie para desarrollo libre de raíces.',
      };
    }

    if (c.includes('jardinera')) {
      return {
        img: '/plants/planta-jardinera.jpg',
        title: 'Jardinera de Balcón',
        desc: 'Contenedor alargado ideal para galerías, ventanas y balcones.',
      };
    }

    return {
      img: '/plants/planta-maceta.jpg',
      title: 'Planta en Maceta',
      desc: 'Cultivo individual en maceta versátil para cualquier ambiente.',
    };
  });

  loadProvisionalPlant(query = this.scientificName || this.commonName): void {
    if (!query.trim()) {
      this.provisionalPlant.set(null);
      this.provisionalError.set(false);
      return;
    }

    this.provisionalLoading.set(true);
    this.provisionalError.set(false);
    this.provisionalPlant.set(null);

    this.plantService.getProvisionalPlant(query).subscribe({
      next: (plant) => {
        if (!plant) {
          this.provisionalError.set(true);
        } else {
          this.provisionalPlant.set(plant);
        }
        this.provisionalLoading.set(false);
      },
      error: () => {
        this.provisionalError.set(true);
        this.provisionalLoading.set(false);
      },
    });
  }

  readonly environmentLabel = computed(() => {
    const labels: Record<Exclude<Environment, null>, string> = {
      indoor: 'Interior',
      outdoor: 'Exterior',
      covered: 'Semicubierto',
    };
    return this.environment() ? labels[this.environment()!] : 'Sin seleccionar';
  });

  readonly stepConfig = computed(() => {
    const type = this.registerType();
    const isSeed = type === 'seed';
    return {
      list: [
        { id: 'type', label: 'Tipo', value: 1, disabled: false },
        { id: 'ident', label: 'Identificación', value: 2, disabled: !type },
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
    this.identificationMethod.set(null);
    this.revision.set(false);
    this.analysisResult.set(null);
    this.identificationHint.set('');
    this.analysisError.set(null);
  }

  startRegistration(type: Exclude<RegisterType, null>): void {
    this.chooseType(type);
    this.goTo(this.stepConfig().values.ident);
  }

  goTo(step: number): void {
    this.activeStep.set(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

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
    if (this.isAnalyzing()) {
      return;
    }
    if (this.analysisResult()) {
      this.commonName = '';
      this.scientificName = '';
    }
    this.analysisError.set(null);
    this.analysisResult.set(null);
    this.identificationHint.set('');
    this.analysisDurationSeconds.set(null);
    this.analysisElapsedSeconds.set(0);
    this.revision.set(false);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.selectedFile.set(null);
      this.previewUrl.set(null);
      this.analysisError.set('El formato debe ser JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      this.selectedFile.set(null);
      this.previewUrl.set(null);
      this.analysisError.set('La imagen no puede superar los 12 MB.');
      return;
    }

    this.selectedFile.set(file);
    this.aiPhotoName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      this.previewUrl.set(reader.result as string);
    };
    reader.onerror = () => {
      this.selectedFile.set(null);
      this.previewUrl.set(null);
      this.analysisError.set('No se pudo leer la imagen seleccionada.');
    };
    reader.readAsDataURL(file);
  }

  clearFile(event: Event): void {
    event.stopPropagation();
    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.aiPhotoName = '';
    this.analysisResult.set(null);
    this.identificationHint.set('');
    this.analysisError.set(null);
    this.analysisDurationSeconds.set(null);
    this.analysisElapsedSeconds.set(0);
    this.revision.set(false);
  }

  onAnalyzeWithAi(suggestedName = ''): void {
    this.runPlantAnalysis(suggestedName, false);
  }

  onRegenerateWithAi(suggestedName = ''): void {
    this.runPlantAnalysis(suggestedName, true);
  }

  private runPlantAnalysis(suggestedName: string, detailed: boolean): void {
    const photo = this.selectedFile();
    if (!photo || this.isAnalyzing()) {
      return;
    }

    this.isAnalyzing.set(true);
    this.analysisError.set(null);
    this.analysisDurationSeconds.set(null);
    this.analysisElapsedSeconds.set(0);

    const analysisStartedAt = performance.now();
    this.analysisStartedAt = analysisStartedAt;
    this.analysisTimer = setInterval(() => {
      if (this.analysisStartedAt !== null) {
        this.analysisElapsedSeconds.set(
          Math.floor((performance.now() - this.analysisStartedAt) / 1000),
        );
      }
    }, 1000);

    const analysis = detailed
      ? this.plantIdentificationService.reidentify(photo, suggestedName)
      : this.plantIdentificationService.analyze(photo, suggestedName);
    this.analysisSubscription = analysis.subscribe({
      next: (result) => {
        this.analysisSubscription = undefined;
        this.analysisDurationSeconds.set(
          Number(((performance.now() - analysisStartedAt) / 1000).toFixed(1)),
        );
        this.stopAnalysisTimer();
        this.analysisResult.set(result);
        this.revision.set(true);
        this.identificationMethod.set('ai');
        this.commonName = result.planta ?? '';
        this.scientificName = result.fichaPlanta.nombreCientifico ?? '';
        this.identificationHint.set(result.planta ?? '');
        this.isAnalyzing.set(false);
        this.goTo(this.stepConfig().values.review);
      },
      error: (error: unknown) => {
        this.analysisSubscription = undefined;
        this.stopAnalysisTimer();
        this.isAnalyzing.set(false);
        this.analysisError.set(this.getAnalysisErrorMessage(error));
      },
    });
  }

  cancelAnalysis(): void {
    this.analysisSubscription?.unsubscribe();
    this.analysisSubscription = undefined;
    this.stopAnalysisTimer();
    this.isAnalyzing.set(false);
    this.analysisElapsedSeconds.set(0);
  }

  onCompleteManual(): void {
    this.identificationMethod.set('manual');
    this.revision.set(true);
    this.loadProvisionalPlant();
    if (this.location && !this.room) {
      this.room = this.location;
    }
    if (this.registerType() === 'plant') {
      this.revision.set(true);
    }
    this.goTo(
      this.registerType() === 'seed'
        ? this.stepConfig().values.env
        : this.stepConfig().values.review,
    );
  }

  savePlant(): void {
    const environment = this.environment();
    if (!environment || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.saveError.set(false);

    if (this.registerType() === 'seed') {
      const request: CreateSeedRequest = {
        commonName: this.customName.trim() || this.commonName.trim() || 'Semilla sin identificar',
        scientificName: this.scientificName.trim() || 'Sin identificar',
        locationName: this.room,
        environment,
        potType: this.cultivation(),
        imageUrl: '/plants/seedling.png',
        acquiredAt: this.date || undefined,
        notes: this.notes.trim() || undefined,
        quantity: Math.max(1, Number(this.quantity) || 1),
      };

      this.plantService.createSeed(request).subscribe({
        next: (seed) => this.completeCreate(seed.id),
        error: () => this.failCreate(),
      });
      return;
    }

    const request: CreatePlantRequest = {
      name: this.customName.trim() || this.commonName.trim() || 'Planta sin nombre',
      lifecycleStage: 'juvenile',
      environment,
      potType: this.cultivation(),
      acquiredAt: this.date || undefined,
      notes: this.notes.trim() || undefined,
      commonName: this.commonName.trim() || this.customName.trim() || 'Planta sin identificar',
      scientificName: this.scientificName.trim(),
      locationName: this.room,
      imageFile: this.selectedFile() ?? undefined,
    };

    this.plantService.createPlant(request).subscribe({
      next: (plant) => this.completeCreate(plant.id),
      error: () => this.failCreate(),
    });
  }

  reset(): void {
    this.analysisSubscription?.unsubscribe();
    this.analysisSubscription = undefined;
    this.stopAnalysisTimer();
    this.activeStep.set(1);
    this.registerType.set(null);
    this.revision.set(false);
    this.identificationMethod.set(null);
    this.environment.set(null);
    this.created.set(false);
    this.saving.set(false);
    this.saveError.set(false);
    this.provisionalPlant.set(null);
    this.commonName = '';
    this.scientificName = '';
    this.customName = '';
    this.room = '';
    this.location = 'Living / Luz indirecta';
    this.cultivation.set('Maceta');
    this.light.set('Luz indirecta');
    this.date = '';
    this.quantity = 1;
    this.notes = '';
    this.aiPhotoName = '';
    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.createdId.set(null);
    this.analysisResult.set(null);
    this.identificationHint.set('');
    this.analysisError.set(null);
    this.analysisDurationSeconds.set(null);
    this.analysisElapsedSeconds.set(0);
    this.isAnalyzing.set(false);
  }

  private completeCreate(id: string): void {
    this.createdId.set(id);
    this.saving.set(false);
    this.created.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private failCreate(): void {
    this.saving.set(false);
    this.saveError.set(true);
  }

  private stopAnalysisTimer(): void {
    if (this.analysisTimer !== null) {
      clearInterval(this.analysisTimer);
      this.analysisTimer = null;
    }
    this.analysisStartedAt = null;
  }

  ngOnDestroy(): void {
    this.analysisSubscription?.unsubscribe();
    this.stopAnalysisTimer();
  }

  private getAnalysisErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detail = error.error?.detail;
      const title = error.error?.title;
      if (typeof detail === 'string') {
        return detail;
      }
      if (typeof title === 'string') {
        return title;
      }
      if (error.status === 0) {
        return 'No se pudo conectar con BotanIA. Verificá que el backend esté iniciado.';
      }
    }
    return 'No se pudo analizar la imagen. Volvé a intentarlo.';
  }
}
