import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

/* Impresiones UI Optimus */
import { SelectModule } from '@openng/optimus-ui/select';
import { InputGroup } from '@openng/optimus-ui/inputgroup';
import { InputGroupAddon } from '@openng/optimus-ui/inputgroupaddon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { StepperModule } from '@openng/optimus-ui/stepper';
import { DatePickerModule } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';

import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import gsap from 'gsap';

import { AnalysisLoadingModal } from '../../components/analysis-loading-modal/analysis-loading-modal';
import { PlantCompatibility } from '../../components/plant-compatibility/plant-compatibility';
import { ProvisionalSheet } from '../../components/provisional-sheet/provisional-sheet';
import { PlantIdentificationResponse } from '../../models/plant-identification.model';
import {
  CreatePlantRequest,
  CreateSeedRequest,
  ProvisionalPlantData,
} from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';
import { PlantIdentificationService } from '../../services/plant-identification.service';
import { PageTransitionService } from '../../../../utils/animations/page-transition.service';
import { LocationContextStore } from '../../../locations/services/location-context.store';
import { LocationArea } from '../../../locations/models/location-area.model';
import { LocationAreaService } from '../../../locations/services/location-area.service';
import { SpeciesSuggestion } from '../../models/species-suggestion.model';
import { SpeciesSearchService } from '../../services/species-search.service';

type RegisterType = 'plant' | 'seed' | null;
type IdentificationMethod = 'ai' | 'manual' | null;
type Environment = 'indoor' | 'outdoor' | 'covered' | null;

@Component({
  selector: 'app-create-plant',
  imports: [
    SelectModule,
    FormsModule,
    RouterLink,
    StepperModule,
    InputGroup,
    InputGroupAddon,
    InputText,
    DatePickerModule,
    Dialog,
    AnalysisLoadingModal,
    ProvisionalSheet,
    PlantCompatibility,
  ],
  templateUrl: './create-plant.html',
  styleUrls: [
    './create-plant.css',
    './create-plant-review.css',
    './create-plant-light.css',
    './create-plant-responsive.css',
    './create-plant-areas.css',
  ],
})
export class CreatePlant implements OnDestroy {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly plantService = inject(PlantService);
  private readonly plantIdentificationService = inject(PlantIdentificationService);
  private readonly pageTransitionService = inject(PageTransitionService);
  private readonly locationContext = inject(LocationContextStore);
  private readonly locationAreaService = inject(LocationAreaService);
  private readonly speciesSearchService = inject(SpeciesSearchService);

  readonly activeLocationId = this.locationContext.activeLocationId;
  readonly locationAreas = signal<LocationArea[]>([]);
  readonly suggestedAreas = ['Balcón', 'Patio', 'Living', 'Cocina', 'Galería'];
  readonly areaOptions = computed(() =>
    [
      ...this.locationAreas(),
      ...this.suggestedAreas
        .filter(
          (name) =>
            !this.locationAreas().some(
              (area) => area.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
            ),
        )
        .map((name) => ({ name })),
      { name: 'Agregar ambiente…', value: '__new__' },
    ].map((area) => ({ ...area, value: 'value' in area ? area.value : area.name })),
  );
  readonly locationAreasLoading = signal(false);
  readonly locationAreasError = signal(false);
  readonly showNewAreaModal = signal(false);
  readonly newAreaName = signal('');
  readonly savingArea = signal(false);
  readonly newAreaError = signal('');

  readonly activeStep = signal(1);
  readonly registerType = signal<RegisterType>(null);
  readonly revision = signal(false);
  readonly identificationMethod = signal<IdentificationMethod>(null);
  readonly environment = signal<Environment>(null);
  readonly created = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal(false);
  readonly saveErrorMessage = signal('');

  readonly provisionalPlant = signal<ProvisionalPlantData | null>(null);
  readonly provisionalLoading = signal(false);
  readonly provisionalError = signal(false);

  readonly isDragging = signal(false);
  readonly isAnalyzing = signal(false);
  readonly analysisIsRegenerating = signal(false);
  readonly analysisElapsedSeconds = signal(0);
  readonly analysisDurationSeconds = signal<number | null>(null);
  readonly analysisError = signal<string | null>(null);
  readonly analysisResult = signal<PlantIdentificationResponse | null>(null);

  readonly speciesConfirmed = signal(false);
  readonly identificationHint = signal('');
  readonly speciesSuggestions = signal<SpeciesSuggestion[]>([]);
  readonly speciesSearchLoading = signal(false);
  readonly speciesSearchError = signal(false);
  readonly speciesSearchAttempted = signal(false);

  readonly aiSelectedFile = signal<File | null>(null);
  readonly aiPreviewUrl = signal<string | null>(null);
  readonly manualSelectedFile = signal<File | null>(null);
  readonly manualPreviewUrl = signal<string | null>(null);
  readonly createdId = signal<string | null>(null);

  private analysisStartedAt: number | null = null;
  private analysisTimer: ReturnType<typeof setInterval> | null = null;
  private analysisSubscription?: Subscription;

  private isStepAnimating = false;
  private activeStepTimeline?: gsap.core.Timeline;

  commonName = '';
  scientificName = '';
  customName = '';
  room = '';
  location = 'Living / Luz indirecta';
  readonly light = signal('Luz indirecta');
  readonly cultivation = signal('Maceta');
  date: Date | string = '';
  quantity = 1;
  notes = '';
  aiPhotoName = '';

  constructor() {
    effect(() => {
      const locationId = this.activeLocationId();
      this.room = '';
      this.showNewAreaModal.set(false);
      if (!locationId) {
        this.locationAreas.set([]);
        this.locationAreasLoading.set(false);
        this.locationAreasError.set(false);
        return;
      }
      untracked(() => this.loadLocationAreas(locationId));
    });
  }

  private loadLocationAreas(locationId: string): void {
    this.locationAreasLoading.set(true);
    this.locationAreasError.set(false);
    this.locationAreaService.getByLocation(locationId).subscribe({
      next: (areas) => {
        if (this.activeLocationId() !== locationId) return;
        this.locationAreas.set(areas);
        this.locationAreasLoading.set(false);
        if (areas.length === 0) {
          this.room = '';
        } else if (!areas.some((area) => area.name === this.room)) {
          this.room = areas[0].name;
        }
      },
      error: () => {
        if (this.activeLocationId() !== locationId) return;
        this.locationAreas.set([]);
        this.locationAreasLoading.set(false);
        this.locationAreasError.set(true);
      },
    });
  }

  onAreaSelectionChange(value: string): void {
    if (value === '__new__') {
      this.room = '';
      this.openNewAreaModal();
      return;
    }
    if (this.locationAreas().some((area) => area.name === value)) {
      this.room = value;
    } else {
      this.room = '';
      this.newAreaName.set(value);
      this.createLocationArea();
    }
  }

  areaDisplayName(name: string): string {
    return name.replace(/\s*[-–—]\s*(sinergia|conflicto|neutral)\s*$/i, '').trim();
  }

  openNewAreaModal(): void {
    this.newAreaName.set('');
    this.newAreaError.set('');
    this.showNewAreaModal.set(true);
  }

  closeNewAreaModal(): void {
    if (!this.savingArea()) this.showNewAreaModal.set(false);
  }

  createLocationArea(): void {
    const locationId = this.activeLocationId();
    const name = this.newAreaName().trim();
    if (!locationId || !name || this.savingArea()) return;

    this.savingArea.set(true);
    this.newAreaError.set('');
    this.locationAreaService.ensure(locationId, name).subscribe({
      next: (area) => {
        this.savingArea.set(false);
        if (this.activeLocationId() !== locationId) return;
        this.locationAreas.update((areas) =>
          [...areas.filter((item) => item.id !== area.id), area].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        );
        this.room = area.name;
        this.savingArea.set(false);
        this.showNewAreaModal.set(false);
      },
      error: (error) => {
        this.savingArea.set(false);
        if (this.activeLocationId() !== locationId) return;
        this.newAreaError.set(
          error?.error?.detail ?? 'No se pudo crear el ambiente. Intentá nuevamente.',
        );
      },
    });
  }

  readonly typeLabel = computed(() => (this.registerType() === 'seed' ? 'Semilla' : 'Planta'));

  readonly methodLabel = computed(() =>
    this.registerType() === 'seed'
      ? 'Selección manual'
      : this.identificationMethod() === 'ai'
        ? 'Identificación con IA'
        : 'Carga manual',
  );

  get selectedFile(): File | null {
    return this.aiSelectedFile() || this.manualSelectedFile();
  }

  get previewUrl(): string | null {
    return this.aiPreviewUrl() || this.manualPreviewUrl();
  }

  readonly showShadowOption = computed(() => {
    const cultivation = this.cultivation().toLowerCase();
    return !cultivation.includes('almácigo') && !cultivation.includes('tierra');
  });

  readonly showIndirectOption = computed(() => {
    const cultivation = this.cultivation().toLowerCase();
    return !cultivation.includes('tierra');
  });

  selectCultivation(type: string): void {
    this.cultivation.set(type);

    if ((type === 'Almácigo' || type === 'Tierra directa') && this.light() === 'Sombra') {
      this.light.set('Luz indirecta');
    }

    if (type === 'Tierra directa' && this.light() === 'Luz indirecta') {
      this.light.set('Sol parcial');
    }
  }

  readonly environmentIllustration = computed(() => {
    const cultivation = this.cultivation().toLowerCase();

    if (cultivation.includes('almácigo')) {
      return {
        img: '/plants/planta-almacigo.jpg',
        title: 'Bandeja de Almácigo',
        desc: 'Espacio protegido y cálido para la germinación inicial de semillas.',
      };
    }

    if (cultivation.includes('tierra')) {
      return {
        img: '/plants/planta-tierra-directa.jpg',
        title: 'Cultivo en Tierra Directa',
        desc: 'Suelo abierto a la intemperie para desarrollo libre de raíces.',
      };
    }

    if (cultivation.includes('jardinera')) {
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

  readonly environmentLabel = computed(() => {
    const labels: Record<Exclude<Environment, null>, string> = {
      indoor: 'Interior',
      outdoor: 'Exterior',
      covered: 'Semicubierto',
    };
    const environment = this.environment();
    return environment ? labels[environment] : 'Sin seleccionar';
  });

  readonly stepConfig = computed(() => {
    const isSeed = this.registerType() === 'seed';
    return {
      list: [
        {
          id: 'type',
          label: 'Tipo',
          value: 1,
          disabled: false,
        },
        {
          id: 'ident',
          label: 'Identificación',
          value: 2,
          disabled: !this.registerType(),
        },
        ...(!isSeed
          ? [
              {
                id: 'review',
                label: 'Revisión',
                value: 3,
                disabled: !this.revision(),
              },
            ]
          : []),
        {
          id: 'env',
          label: 'Entorno',
          value: isSeed ? 3 : 4,
          disabled: !this.identificationMethod(),
        },
        {
          id: 'compat',
          label: 'Compatibilidad',
          value: isSeed ? 4 : 5,
          disabled: !this.environment() || !this.room || this.savingArea(),
        },
        {
          id: 'conf',
          label: 'Confirmación',
          value: isSeed ? 5 : 6,
          disabled: !this.environment() || !this.room || this.savingArea(),
        },
      ],
      values: {
        type: 1,
        ident: 2,
        review: 3,
        env: isSeed ? 3 : 4,
        compat: isSeed ? 4 : 5,
        conf: isSeed ? 5 : 6,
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

  onStepperValueChange(step: number | undefined): void {
    if (step == null || step === this.activeStep()) {
      return;
    }
    this.goTo(step);
  }

  goTo(step: number): void {
    const currentStep = this.activeStep();
    if (step === currentStep || this.isStepAnimating) {
      return;
    }

    const shell = this.elementRef.nativeElement.querySelector(
      '.stepper-shell',
    ) as HTMLElement | null;

    if (!shell) {
      this.activeStep.set(step);
      return;
    }

    const getVisibleStep = (): HTMLElement | null => {
      const elements = shell.querySelectorAll('.step-content');
      return (
        (Array.from(elements).find((element) => element.getClientRects().length > 0) as
          HTMLElement | undefined) ?? null
      );
    };

    const currentContent = getVisibleStep();
    if (!currentContent) {
      this.activeStep.set(step);
      return;
    }

    const forward = step > currentStep;
    const exitX = forward ? -35 : 35;
    const enterX = forward ? 35 : -35;

    this.isStepAnimating = true;
    this.activeStepTimeline?.kill();
    gsap.killTweensOf(currentContent);

    this.activeStepTimeline = gsap.timeline({
      onComplete: () => {
        this.activeStep.set(step);
        const stepperShellTop = shell.getBoundingClientRect().top + window.pageYOffset - 20;
        window.scrollTo({
          top: Math.max(0, stepperShellTop),
          behavior: 'smooth',
        });

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const nextContent = getVisibleStep();
            if (!nextContent) {
              this.isStepAnimating = false;
              this.activeStepTimeline = undefined;
              return;
            }

            gsap.killTweensOf(nextContent);
            this.activeStepTimeline = gsap.timeline({
              onComplete: () => {
                gsap.set(nextContent, {
                  clearProps: 'transform,opacity,visibility',
                });
                this.isStepAnimating = false;
                this.activeStepTimeline = undefined;
              },
            });

            this.activeStepTimeline.fromTo(
              nextContent,
              {
                x: enterX,
                autoAlpha: 0,
              },
              {
                x: 0,
                autoAlpha: 1,
                duration: 0.46,
                ease: 'power3.out',
              },
            );
          });
        });
      },
    });

    this.activeStepTimeline.to(currentContent, {
      x: exitX,
      autoAlpha: 0,
      duration: 0.32,
      ease: 'power2.in',
    });
  }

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

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.handleAiFile(files[0]);
    }
  }

  onAiFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleAiFile(input.files[0]);
    }
  }

  handleAiFile(file: File): void {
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
      this.aiSelectedFile.set(null);
      this.aiPreviewUrl.set(null);
      this.analysisError.set('El formato debe ser JPG, PNG o WEBP.');
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      this.aiSelectedFile.set(null);
      this.aiPreviewUrl.set(null);
      this.analysisError.set('La imagen no puede superar los 12 MB.');
      return;
    }

    this.aiSelectedFile.set(file);
    this.aiPhotoName = file.name;

    const reader = new FileReader();
    reader.onload = () => {
      this.aiPreviewUrl.set(reader.result as string);
    };
    reader.onerror = () => {
      this.aiSelectedFile.set(null);
      this.aiPreviewUrl.set(null);
      this.analysisError.set('No se pudo leer la imagen seleccionada.');
    };
    reader.readAsDataURL(file);
  }

  clearAiFile(event: Event): void {
    event.stopPropagation();
    this.aiSelectedFile.set(null);
    this.aiPreviewUrl.set(null);
    this.aiPhotoName = '';
    this.analysisResult.set(null);
    this.identificationHint.set('');
    this.analysisError.set(null);
    this.analysisDurationSeconds.set(null);
    this.analysisElapsedSeconds.set(0);
    this.revision.set(false);
  }

  onManualFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleManualFile(input.files[0]);
    }
  }

  handleManualFile(file: File): void {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.manualSelectedFile.set(null);
      this.manualPreviewUrl.set(null);
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      this.manualSelectedFile.set(null);
      this.manualPreviewUrl.set(null);
      return;
    }

    this.manualSelectedFile.set(file);
    const reader = new FileReader();
    reader.onload = () => {
      this.manualPreviewUrl.set(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  clearManualFile(event: Event): void {
    event.stopPropagation();
    this.manualSelectedFile.set(null);
    this.manualPreviewUrl.set(null);
  }

  onAnalyzeWithAi(suggestedName = ''): void {
    this.runPlantAnalysis(suggestedName, false);
  }

  onRegenerateWithAi(suggestedName = ''): void {
    this.runPlantAnalysis(suggestedName, true);
  }

  private runPlantAnalysis(suggestedName: string, detailed: boolean): void {
    const photo = this.aiSelectedFile();
    if (!photo || this.isAnalyzing()) {
      return;
    }

    this.isAnalyzing.set(true);
    this.analysisIsRegenerating.set(detailed);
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
      ? this.plantIdentificationService.reidentify(photo)
      : this.plantIdentificationService.analyze(photo, suggestedName);

    this.analysisSubscription = analysis.subscribe({
      next: (result) => {
        this.analysisSubscription = undefined;
        this.analysisDurationSeconds.set(
          Number(((performance.now() - analysisStartedAt) / 1000).toFixed(1)),
        );
        this.stopAnalysisTimer();

        const displayedResult = detailed
          ? this.mergePlantNetResult(this.analysisResult(), result)
          : result;

        this.analysisResult.set(displayedResult);
        this.speciesConfirmed.set(false);
        this.revision.set(true);
        this.identificationMethod.set('ai');
        this.commonName = displayedResult.planta ?? '';
        this.scientificName = displayedResult.fichaPlanta.nombreCientifico ?? '';
        this.identificationHint.set(displayedResult.planta ?? '');
        this.isAnalyzing.set(false);

        this.goTo(this.stepConfig().values.review);
      },
      error: (error: unknown) => {
        this.analysisSubscription = undefined;
        this.stopAnalysisTimer();
        this.isAnalyzing.set(false);
        this.analysisIsRegenerating.set(false);
        this.analysisError.set(this.getAnalysisErrorMessage(error));
      },
    });
  }

  private mergePlantNetResult(
    previous: PlantIdentificationResponse | null,
    plantNet: PlantIdentificationResponse,
  ): PlantIdentificationResponse {
    if (!previous) {
      return plantNet;
    }

    const didNotIdentify = plantNet.planta?.toLocaleLowerCase() === 'indeterminada';

    return {
      ...plantNet,
      planta: didNotIdentify ? previous.planta : plantNet.planta,
      confianza: didNotIdentify ? previous.confianza : plantNet.confianza,
      habito: plantNet.habito ?? previous.habito,
      advertencias: [...new Set([...previous.advertencias, ...plantNet.advertencias])],
      diagnosticoVisual: plantNet.diagnosticoVisual ?? previous.diagnosticoVisual,
      fichaPlanta: {
        ...previous.fichaPlanta,
        ...plantNet.fichaPlanta,
        nombreCientifico: didNotIdentify
          ? previous.fichaPlanta.nombreCientifico
          : (plantNet.fichaPlanta.nombreCientifico ?? previous.fichaPlanta.nombreCientifico),
        tipoPlanta: plantNet.fichaPlanta.tipoPlanta ?? previous.fichaPlanta.tipoPlanta,
        demandaAgua:
          plantNet.fichaPlanta.demandaAgua === 'desconocida'
            ? previous.fichaPlanta.demandaAgua
            : plantNet.fichaPlanta.demandaAgua,
        luzRecomendada: plantNet.fichaPlanta.luzRecomendada ?? previous.fichaPlanta.luzRecomendada,
        sustratoRecomendado:
          plantNet.fichaPlanta.sustratoRecomendado ?? previous.fichaPlanta.sustratoRecomendado,
        criterioRiego: plantNet.fichaPlanta.criterioRiego ?? previous.fichaPlanta.criterioRiego,
      },
    };
  }

  onIdentificationResultChange(result: PlantIdentificationResponse): void {
    const previous = this.analysisResult();
    if (
      previous?.planta !== result.planta ||
      previous.fichaPlanta.nombreCientifico !== result.fichaPlanta.nombreCientifico
    ) {
      this.speciesConfirmed.set(false);
    }
    this.analysisResult.set(result);
    this.commonName = result.planta ?? '';
    this.scientificName = result.fichaPlanta.nombreCientifico ?? '';
    this.identificationHint.set(result.planta ?? '');
  }

  cancelAnalysis(): void {
    this.analysisSubscription?.unsubscribe();
    this.analysisSubscription = undefined;
    this.stopAnalysisTimer();
    this.isAnalyzing.set(false);
    this.analysisIsRegenerating.set(false);
    this.analysisElapsedSeconds.set(0);
  }

  onCompatibilityRoomSelected(newRoom: string): void {
    this.room = newRoom;
  }

  onCompatibilityConfirm(confirmedRoom: string): void {
    this.room = confirmedRoom;
    this.goTo(this.stepConfig().values.conf);
  }

  onCompleteManual(): void {
    if (!this.speciesConfirmed()) {
      this.searchManualSpecies();
      return;
    }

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

  searchManualSpecies(): void {
    const query = this.commonName.trim();
    this.speciesSearchAttempted.set(true);
    this.speciesSearchError.set(false);
    this.speciesSuggestions.set([]);

    if (query.length < 2) {
      return;
    }

    this.speciesSearchLoading.set(true);
    this.speciesSearchService
      .search(query)
      .pipe(finalize(() => this.speciesSearchLoading.set(false)))
      .subscribe({
        next: (suggestions) => this.speciesSuggestions.set(suggestions),
        error: () => this.speciesSearchError.set(true),
      });
  }

  selectManualSpecies(suggestion: SpeciesSuggestion): void {
    this.commonName = suggestion.commonName;
    this.scientificName = suggestion.scientificName;
    this.speciesConfirmed.set(true);
    this.speciesSearchAttempted.set(false);
    this.speciesSuggestions.set([]);
    this.speciesSearchError.set(false);
  }

  identifyManualPhoto(): void {
    const photo = this.manualSelectedFile();
    if (!photo || this.isAnalyzing()) {
      return;
    }

    this.isAnalyzing.set(true);
    this.analysisIsRegenerating.set(false);
    this.analysisError.set(null);
    this.analysisElapsedSeconds.set(0);
    this.analysisStartedAt = performance.now();
    this.analysisTimer = setInterval(() => {
      if (this.analysisStartedAt !== null) {
        this.analysisElapsedSeconds.set(
          Math.floor((performance.now() - this.analysisStartedAt) / 1000),
        );
      }
    }, 1000);

    this.analysisSubscription = this.plantIdentificationService
      .analyze(photo, this.commonName.trim())
      .subscribe({
        next: (result) => {
          this.analysisSubscription = undefined;
          this.stopAnalysisTimer();
          this.analysisResult.set(result);
          this.identificationMethod.set('ai');
          this.commonName = result.planta ?? this.commonName;
          this.scientificName = result.fichaPlanta.nombreCientifico ?? '';
          this.speciesConfirmed.set(Boolean(this.scientificName));
          this.isAnalyzing.set(false);
          if (this.speciesConfirmed()) {
            this.goTo(this.stepConfig().values.review);
          }
        },
        error: (error: unknown) => {
          this.analysisSubscription = undefined;
          this.stopAnalysisTimer();
          this.isAnalyzing.set(false);
          this.analysisError.set(this.getAnalysisErrorMessage(error));
        },
      });
  }

  savePlant(): void {
    const environment = this.environment();
    const locationId = this.locationContext.activeLocationId();
    const acquiredAt = this.formatDateOnly(this.date);

    if (
      !environment ||
      !locationId ||
      this.saving() ||
      this.savingArea() ||
      !this.locationAreas().some((area) => area.name === this.room)
    ) {
      return;
    }

    this.saving.set(true);
    this.saveError.set(false);
    this.saveErrorMessage.set('');

    if (this.registerType() === 'seed') {
      const request: CreateSeedRequest = {
        commonName: this.customName.trim() || this.commonName.trim() || 'Semilla sin identificar',
        scientificName: this.scientificName.trim() || 'Sin identificar',
        locationId,
        locationName: this.room,
        environment,
        potType: this.cultivation(),
        imageUrl: '/plants/seedling.png',
        acquiredAt,
        notes: this.notes.trim() || undefined,
        quantity: Math.max(1, Number(this.quantity) || 1),
        locationAreaId: this.locationAreas().find((area) => area.name === this.room)?.id,
      };

      this.plantService.createSeed(request).subscribe({
        next: (seed) => this.completeCreate(seed.id),
        error: (error: HttpErrorResponse) => this.failCreate(error),
      });
      return;
    }

    const request: CreatePlantRequest = {
      name: this.customName.trim() || this.commonName.trim() || 'Planta sin nombre',
      lifecycleStage: 'juvenile',
      environment,
      potType: this.cultivation(),
      acquiredAt,
      notes: this.notes.trim() || undefined,
      category: this.analysisResult()?.fichaPlanta.tipoPlanta ?? undefined,
      commonName: this.commonName.trim() || this.customName.trim() || 'Planta sin identificar',
      scientificName: this.scientificName.trim(),
      locationId,
      locationAreaId: this.locationAreas().find((area) => area.name === this.room)?.id,
      locationName: this.room,
      imageFile: this.aiSelectedFile() ?? this.manualSelectedFile() ?? undefined,
      identificationResult:
        this.identificationMethod() === 'ai' ? (this.analysisResult() ?? undefined) : undefined,
    };

    this.plantService.createPlant(request).subscribe({
      next: (plant) => this.completeCreate(plant.id),
      error: (error: HttpErrorResponse) => this.failCreate(error),
    });
  }

  reset(): void {
    this.analysisSubscription?.unsubscribe();
    this.analysisSubscription = undefined;
    this.stopAnalysisTimer();
    this.activeStepTimeline?.kill();
    this.activeStepTimeline = undefined;
    this.isStepAnimating = false;

    this.activeStep.set(1);
    this.registerType.set(null);
    this.revision.set(false);
    this.identificationMethod.set(null);
    this.environment.set(null);
    this.created.set(false);
    this.saving.set(false);
    this.saveError.set(false);
    this.saveErrorMessage.set('');

    this.provisionalPlant.set(null);
    this.provisionalLoading.set(false);
    this.provisionalError.set(false);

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

    this.aiSelectedFile.set(null);
    this.aiPreviewUrl.set(null);
    this.manualSelectedFile.set(null);
    this.manualPreviewUrl.set(null);
    this.createdId.set(null);

    this.analysisResult.set(null);
    this.speciesConfirmed.set(false);
    this.speciesSuggestions.set([]);
    this.speciesSearchAttempted.set(false);
    this.speciesSearchError.set(false);
    this.speciesSearchLoading.set(false);
    this.identificationHint.set('');
    this.analysisError.set(null);
    this.analysisDurationSeconds.set(null);
    this.analysisElapsedSeconds.set(0);
    this.isAnalyzing.set(false);
    this.isDragging.set(false);
  }

  private completeCreate(id: string): void {
    this.createdId.set(id);
    this.saving.set(false);
    this.created.set(true);

    setTimeout(() => {
      const successCard = document.querySelector<HTMLElement>('.success-card');
      if (successCard) {
        gsap.fromTo(
          successCard,
          {
            opacity: 0,
            scale: 0.95,
            y: 30,
          },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.5,
            ease: 'back.out(1.2)',
          },
        );
      }
    }, 50);
  }

  private failCreate(error?: HttpErrorResponse): void {
    this.saving.set(false);
    this.saveError.set(true);
    const validationErrors = error?.error?.errors as Record<string, string[] | string> | undefined;
    const validationDetail = validationErrors
      ? Object.entries(validationErrors)
          .flatMap(([field, messages]) => {
            const values = Array.isArray(messages) ? messages : [messages];
            return values.map((message) => `${field}: ${message}`);
          })
          .join(' ')
      : '';
    const detail = validationDetail || error?.error?.detail || error?.error?.title;
    this.saveErrorMessage.set(
      typeof detail === 'string' ? detail : 'No se pudo guardar la ficha. Probá de nuevo.',
    );
    console.error('No se pudo guardar la ficha.', error);
  }

  private formatDateOnly(value: Date | string): string | undefined {
    if (!value) {
      return undefined;
    }

    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) {
        return undefined;
      }

      const year = value.getFullYear();
      const month = String(value.getMonth() + 1).padStart(2, '0');
      const day = String(value.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    const trimmed = value.trim();
    if (!trimmed) {
      return undefined;
    }

    const isoDate = trimmed.match(/^\d{4}-\d{2}-\d{2}$/);
    if (isoDate) {
      return trimmed;
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      return undefined;
    }

    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatDateForDisplay(value: Date | string): string {
    if (!value) {
      return 'Sin fecha';
    }

    let day: number;
    let month: number;
    let year: number;

    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) {
        return 'Sin fecha';
      }
      day = value.getDate();
      month = value.getMonth();
      year = value.getFullYear();
    } else {
      const trimmed = value.trim();
      const isoDate = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
      const localizedDate = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

      if (isoDate) {
        year = Number(isoDate[1]);
        month = Number(isoDate[2]) - 1;
        day = Number(isoDate[3]);
      } else if (localizedDate) {
        day = Number(localizedDate[1]);
        month = Number(localizedDate[2]) - 1;
        year = Number(localizedDate[3]);
      } else {
        const parsed = new Date(trimmed);
        if (Number.isNaN(parsed.getTime())) {
          return 'Sin fecha';
        }
        day = parsed.getDate();
        month = parsed.getMonth();
        year = parsed.getFullYear();
      }
    }

    const months = [
      'enero',
      'febrero',
      'marzo',
      'abril',
      'mayo',
      'junio',
      'julio',
      'agosto',
      'septiembre',
      'octubre',
      'noviembre',
      'diciembre',
    ];

    return `${day} de ${months[month]} de ${year}`;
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
    this.activeStepTimeline?.kill();
    this.pageTransitionService.destroy();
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
