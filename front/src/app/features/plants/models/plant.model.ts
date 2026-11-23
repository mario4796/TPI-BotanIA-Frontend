import type {
  EvaluationContextUsedDto,
  EvaluationFeedbackDto,
} from './evaluation-feedback.model';
import type { PlantIdentificationResponse } from './plant-identification.model';

export type LifecycleStage = 'seed' | 'seedling' | 'juvenile' | 'mature';
export type PlantEnvironment = 'indoor' | 'outdoor' | 'covered';
export type PlantCategory = 'Vegetales' | 'Aromáticas' | 'Suculentas' | 'Flores' | 'Otras';
export type PlantHealthStatus =
  | 'Saludable'
  | 'Recuperándose'
  | 'Estable'
  | 'Atender'
  | 'Empeorando'
  | 'Crítico'
  | 'Sin diagnóstico';

export interface PlantComparisonDiagnosis {
  healthStatus:
    | 'healthy'
    | 'recovering'
    | 'stable'
    | 'mild_stress'
    | 'worsening'
    | 'critical'
    | 'unknown';
  confidence: number;
  summary: string;
  visibleChanges: string[];
  possibleIssues: string[];
  recommendations: string[];
  assessedAt: string;
  referencePhotoStorageKey: string;
  referencePhotoKind: 'profile' | 'diagnosis';
  referencePhotoCapturedAt: string;
  currentPhotoStorageKey: string;
  evaluationId?: string | null;
  contextualSummary?: string | null;
  contextualRecommendations?: string[];
  contextUsed?: EvaluationContextUsedDto | null;
  conditionCode?: string | null;
  conditionName?: string | null;
}

export interface Plant {
  id: string;
  ownerUserId: string;
  speciesId?: string;
  locationId?: string;
  locationAreaId?: string;
  locationName?: string;
  name: string;
  lifecycleStage: LifecycleStage;
  environment?: PlantEnvironment;
  potType?: string;
  potVolumeLiters?: number;
  acquiredAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export type CreatePlantRequest = Omit<
  Plant,
  'id' | 'ownerUserId' | 'createdAt' | 'updatedAt' | 'archivedAt'
> & {
  commonName: string;
  scientificName: string;
  category?: string;
  locationName: string;
  locationAreaId?: string;
  imageUrl?: string;
  imageFile?: File;
  identificationResult?: PlantIdentificationResponse;
};

export type UpdatePlantRequest = Partial<CreatePlantRequest>;

export interface CreateSeedRequest {
  commonName: string;
  scientificName: string;
  locationId: string;
  locationAreaId?: string;
  locationName: string;
  environment?: PlantEnvironment;
  potType?: string;
  imageUrl?: string;
  acquiredAt?: string;
  notes?: string;
  quantity: number;
}

export interface PlantCareTask {
  id: string;
  plantId: string;
  title: string;
  type: 'watering' | 'fertilizing' | 'pruning' | 'inspection' | 'other';
  scheduledAt: string;
  status: 'pending' | 'completed' | 'skipped';
}

export interface PlantCatalogItem {
  id: string;
  locationId?: string | null;
  locationAreaId?: string | null;
  name: string;
  scientificName: string;
  location: string;
  status: PlantHealthStatus;
  moisture: number | null;
  nextWatering: string;
  category: PlantCategory;
  image: string;
  alt: string;
  lifecycleStage: LifecycleStage;
}
export interface PlantSheetData {
  id: string;
  nombre: string;
  nombreCientifico: string;
  imagenUrl: string;
  etiquetas: string;
  descripcion: string;
  sensor: { conectado: boolean; idUnidad?: string };
  diagnostico: { estado: string; colorTema: string };
  cuidadosRecomendados: {
    luz: string | null;
    humedadSuelo: string | null;
    temperaturaAmbiente: string | null;
    humedadAmbiente: string | null;
  };
  proximaFertilizacion: string;
  recomendaciones: { title: string; description: string }[];
  calendario: CalendarioItemDto[];
  desarrolloSeedling?: SeedlingDevelopmentData | null;
}

export interface SeedSheetData {
  id: string;
  nombre: string;
  nombreCientifico: string;
  imagenUrl: string;
  fechaSiembra: string;
  ubicacion: string;
  diasEstimadosGerminacion: number;
  regadaHoy: boolean;
  notas: string;
  cantidad: number;
  environment?: PlantEnvironment;
  potType?: string;
  calendario: CalendarioItemDto[];
}

export interface SeedlingSheetData {
  id: string;
  name: string;
  scientificName: string | null;
  location: string;
  sproutDate: string; 
  image: string | null;
  moisture: number | null;
  acclimationStage: 'cotyledons' | 'true_leaves' | 'hardened_stem';
  completedMilestones: SeedlingMilestone[];
  development: SeedlingDevelopmentData;
  calendario: CalendarioItemDto[];
}
export interface CalendarioItemDto {
  id: string;
  dia: string;
  tarea: string;
  colorTexto: string;
  esHoy: boolean;
  actionType: string;
  status: string;
  dueAt: string | null;
  hasCareNote?: boolean;
}

export interface SeedlingDevelopmentData {
  cotyledonsUnfolded: boolean;
  trueLeavesAppeared: boolean;
  stemHardened: boolean;
  daysUntilAcclimationComplete: number | null;
  transplantedAt: string | null;
}
export type SeedlingMilestone = 'cotyledons' | 'true_leaves' | 'hardened_stem';

export type PlantRegistrationView =
  | { kind: 'plant'; data: PlantSheetData }
  | { kind: 'seed'; data: SeedSheetData }
  | { kind: 'seedling'; data: SeedlingSheetData };

export interface ProvisionalPlantData {
  commonName: string;
  scientificName: string;
  imageUrl: string;
  typeLabel: string;
  waterDemand: string;
  confidenceLabel: string;
  lightAdvice: string;
  substrateAdvice: string;
  wateringAdvice: string;
  warnings: string[];
}

export interface PlantFile {
  name: string;
  scientificName: string;
  photo: string;
  photoAlt: string;
  caseLabel: string;
  location: string;
  backLink: string;
}

export type TimelineStatus = 'critical' | 'attention' | 'healthy';
export type TimelineEntryType = 'assessment' | 'care' | 'task';
export type TimelineFilter = 'all' | 'care' | 'critical' | 'photos';

export interface TimelineObservation {
  id: string;
  author: string;
  timeLabel: string;
  text: string;
}

export interface TimelineProtocol {
  title: string;
  body: string;
}

export interface TimelineTelemetry {
  humidity: number | null;
  lux: number | null;
  temperature: number | null;
}

export interface TimelineMilestoneData {
  id: string;
  status: TimelineStatus;
  title: string;
  dateLabel: string;
  time: string;
  source: string;
  actionBadge?: string;
  extraBadge?: string;
  description: string;
  protocol?: TimelineProtocol;
  observations: TimelineObservation[];
  telemetry: TimelineTelemetry;
  hasPhoto: boolean;
  photoUrl?: string;
  photoCaption?: string;
  observationPlaceholder: string;
  evaluationId?: string | null;
  feedback?: EvaluationFeedbackDto | null;
  contextualSummary?: string | null;
  contextualRecommendations?: string[];
  contextUsed?: EvaluationContextUsedDto | null;
  entryType?: TimelineEntryType;
  canAddObservation?: boolean;
  careNote?: string | null;
}

export interface PlantTimelineData {
  plant: PlantFile;
  milestones: TimelineMilestoneData[];
}

export interface RescueStepBodyPart {
  text: string;
  emph?: boolean;
}

export interface RescueStep {
  id: string;
  number: string;
  category: string;
  tone: 'urgent' | 'neutral' | 'care';
  icon: string;
  title: string;
  body: RescueStepBodyPart[];
  tip: string;
}

export interface EmergencyPlantData {
  name: string;
  scientificName: string;
  photo: string;
  status: string;
  diagnosis: string;
  recovery: number;
  humidity: number;
  humidityIdeal: string;
  lightNote: string;
  lightNoteDesc: string;
  foliar: string;
  foliarNote: string;
}

export interface EmergencyPlanData {
  plantId: string;
  plant: EmergencyPlantData;
  steps: RescueStep[];
}
