export type LifecycleStage = 'seed' | 'seedling' | 'juvenile' | 'mature';
export type PlantEnvironment = 'indoor' | 'outdoor' | 'covered';
export type PlantCategory = 'Vegetales' | 'Aromáticas' | 'Suculentas' | 'Flores' | 'Otras';
export type PlantHealthStatus = 'Saludable' | 'Atender' | 'Crítico' | 'Sin diagnóstico';

export interface Plant {
  id: string;
  ownerUserId: string;
  speciesId?: string;
  locationId?: string;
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
  category?: PlantCategory;
  locationName: string;
  imageUrl?: string;
};

export type UpdatePlantRequest = Partial<CreatePlantRequest>;

export interface CreateSeedRequest {
  commonName: string;
  scientificName: string;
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
  name: string;
  scientificName: string;
  location: string;
  status: PlantHealthStatus;
  moisture: number | null;
  nextWatering: string;
  category: PlantCategory;
  image: string;
  alt: string;
}
// lo que trae el dto del backend para el catalogo de plantas
export interface PlantCatalogItemDto {
  id: string;
  name: string;
  scientificName: string;
  location: string;
  status: string;
  moisture: number | null;
  nextWatering: string;
  category: string;
  image: string;
  alt: string;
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
  luz: { tipo: string; detalle: string; porcentaje: number };
  humedad: { actual: number | null; rangoOptimo: string };
  proximaFertilizacion: string;
  recomendaciones: { title: string; description: string }[];
  calendario: {
    id: string;
    dia: string;
    tarea: string;
    colorTexto: string;
    esHoy?: boolean;
  }[];
}

// lo que trae el back para la ficha planta
export interface PlantCatalogItemDto {
  id: string;
  name: string;
  scientificName: string;
  location: string;
  status: string;
  moisture: number | null;
  nextWatering: string;
  category: string;
  image: string;
  alt: string;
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
  luz: { tipo: string; detalle: string; porcentaje: number };
  humedad: { actual: number | null; rangoOptimo: string };
  proximaFertilizacion: string;
  recomendaciones: { title: string; description: string }[];
  calendario: {
    id: string;
    dia: string;
    tarea: string;
    colorTexto: string;
    esHoy: boolean;
  }[];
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
}

// lo que trae el back para ficha semilla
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
}
// para distinguir que viene del endpoint , seguro lo cambiemos
export type PlantOrSeedSheetDto = PlantSheetDto | SeedSheetDto;

export type PlantRegistrationView =
  | { kind: 'plant'; data: PlantSheetData }
  | { kind: 'seed'; data: SeedSheetData };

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
  humidity: number;
  lux: number;
  temperature: number;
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
  helpfulYes: number;
  helpfulNo: number;
  telemetry: TimelineTelemetry;
  hasPhoto: boolean;
  photoUrl?: string;
  photoCaption?: string;
  observationPlaceholder: string;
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

export interface RecreationalDiagnosisResult {
  confidence: number;
  commonName: string;
  scientificName: string;
  habit: string;
  light: string;
  visualDiagnosis: string;
}
