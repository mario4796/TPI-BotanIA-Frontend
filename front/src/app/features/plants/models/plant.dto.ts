import type {
  EvaluationContextUsedDto,
  EvaluationFeedbackDto,
} from './evaluation-feedback.model';
import { CalendarioItemDto, LifecycleStage } from "./plant.model";

export interface PlantCatalogItemDto {
  id: string;
  locationId?: string | null;
  locationAreaId?: string | null;
  name: string;
  scientificName: string;
  location: string;
  status: string;
  moisture: number | null;
  nextWatering: string;
  category: string;
  image: string;
  alt: string;
  lifecycleStage: LifecycleStage;
}

export interface PlantSummaryDto {
  id: string;
  name: string;
  speciesCommonName: string | null;
  speciesScientificName: string | null;
  speciesCategory: string | null;
  locationName: string | null;
  lifecycleStage: LifecycleStage;
  environment: string | null;
  potType: string | null;
  potVolumeLiters: number | null;
  photoStorageKey: string | null;
  acquiredAt: string | null;
  createdAt: string;
}

export interface PlantSheetDto {
  id: string;
  nombre: string;
  nombreCientifico: string;
  imageUrl: string;
  etiquetas: string;
  descripcion: string;
  sensor: { conectado: boolean; idUnidad: string | null };
  estado: string;
  cuidadosRecomendados: {
    luz: string | null;
    humedadSuelo: string | null;
    temperaturaAmbiente: string | null;
    humedadAmbiente: string | null;
  };
  proximaFertilizacion: string;
  recomendaciones: { title: string; description: string }[];
  calendario: CalendarioItemDto[];
  desarrolloSeedling?: SeedlingDevelopmentDto | null;
}

export interface SeedSheetDto {
  id: string;
  nombre: string;
  nombreCientifico: string;
  imageUrl: string;
  fechaSiembra: string;
  ubicacion: string;
  diasEstimadosGerminacion: number;
  regadaHoy: boolean;
  notas: string;
  cantidad: number;
  environment: string | null;
  potType: string | null;
  calendario: CalendarioItemDto[]; 
}

export interface SeedlingSheetDto {
  id: string;
  name: string;
  scientificName: string | null;
  location: string;
  sproutDate: string;
  imageUrl: string | null;
  moisture: number | null;
  acclimationStage: 'cotyledons' | 'true_leaves' | 'hardened_stem';
  desarrolloSeedling?: SeedlingDevelopmentDto | null;
  completedMilestones?: ('cotyledons' | 'true_leaves' | 'hardened_stem')[];
  calendario: CalendarioItemDto[];
}

export interface SeedlingDevelopmentDto {
  cotyledonsUnfolded: boolean;
  trueLeavesAppeared: boolean;
  stemHardened: boolean;
  daysUntilAcclimationComplete: number | null;
  transplantedAt: string | null;
}

export type PlantOrSeedSheetDto = PlantSheetDto | SeedSheetDto | SeedlingSheetDto;

export interface CreatePlantTaskRequest {
  actionType: 'water' | 'diagnosis';
  title: string;
  instructions?: string;
  dueAt: string;
}

export interface PlantTaskDto {
  id: string;
  plantId: string;
  actionType: 'water' | 'diagnosis';
  title: string;
  instructions: string | null;
  status: string;
  dueAt: string | null;
}

export interface RecordWateringRequest {
  taskId?: string;
  watered: boolean;
  amount?: number;
  unit?: string;
  notes?: string;
}

export interface WateringResultDto {
  watered: boolean;
  taskId: string | null;
  taskStatus: string | null;
  checkedAt: string;
}

export interface CreatedPlantDto {
  id: string;
  ownerUserId: string;
  name: string;
  lifecycleStage: string;
  environment: string | null;
  potType: string | null;
  potVolumeLiters: number | null;
  acquiredAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  speciesId: string | null;
  locationId: string | null;
  locationName: string | null;
}

export interface PlantTimelineObservationDto {
  id: string;
  author: string;
  createdAt: string;
  text: string;
}

export interface PlantTimelineResponse {
  plant: {
    name: string;
    scientificName: string;
    photoStorageKey: string | null;
    photoAlt: string;
    caseLabel: string;
    location: string;
    backLink: string;
  };
  milestones: Array<{
    id: string;
    occurredAt: string;
    status: 'critical' | 'attention' | 'healthy';
    title: string;
    source: string;
    actionBadge: string | null;
    extraBadge: string | null;
    description: string;
    protocol: { title: string; body: string } | null;
    hasPhoto: boolean;
    photoStorageKey: string | null;
    photoCaption: string | null;
    telemetry: {
      humidity: number | null;
      lightPercent: number | null;
      temperature: number | null;
    } | null;
    observations: PlantTimelineObservationDto[];
    observationPlaceholder: string;
    evaluationId?: string | null;
    feedback?: EvaluationFeedbackDto | null;
    contextualSummary?: string | null;
    contextualRecommendations?: string[] | null;
    contextUsed?: EvaluationContextUsedDto | null;
    entryType?: 'assessment' | 'care' | 'task';
    canAddObservation?: boolean;
    careNote?: string | null;
  }>;
}
