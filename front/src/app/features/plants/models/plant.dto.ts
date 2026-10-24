import { CalendarioItemDto } from "./plant.model";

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
  calendario: CalendarioItemDto[];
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
  completedMilestones?: ('cotyledons' | 'true_leaves' | 'hardened_stem')[];
  calendario: CalendarioItemDto[]; 
}

export type PlantOrSeedSheetDto = PlantSheetDto | SeedSheetDto | SeedlingSheetDto;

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
