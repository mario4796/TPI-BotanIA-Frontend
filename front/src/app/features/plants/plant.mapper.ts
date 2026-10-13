import {
  PlantCatalogItem,
  PlantCatalogItemDto,
  PlantCategory,
  PlantEnvironment,
  PlantHealthStatus,
  PlantOrSeedSheetDto,
  PlantSheetData,
  PlantSheetDto,
  SeedSheetData,
  SeedSheetDto,
} from './plant.model';
import { environment } from '../../../environments/environment';

const HEALTH_STATUSES: readonly PlantHealthStatus[] = [
  'Saludable',
  'Atender',
  'Crítico',
  'Sin diagnóstico',
];
const CATEGORIES: readonly PlantCategory[] = [
  'Vegetales',
  'Aromáticas',
  'Suculentas',
  'Flores',
  'Otras',
];
const ENVIRONMENTS: readonly PlantEnvironment[] = ['indoor', 'outdoor', 'covered'];
const DEFAULT_PLANT_IMAGE = '/plants/potted-plant.png';

const ESTADO_COLOR: Record<string, string> = {
  healthy: 'green',
  thirsty: 'amber',
  sick: 'red',
};

function pickOneOf<T extends string>(
  value: string | null | undefined,
  allowed: readonly T[],
): T | undefined {
  const normalized = value?.trim().toLowerCase();
  return allowed.find((item) => item.toLowerCase() === normalized);
}

function toPlantImageUrl(value: string | null | undefined): string {
  const image = value?.trim();
  if (!image || image === 'demo/plants/default.jpg') {
    return DEFAULT_PLANT_IMAGE;
  }

  if (/^(https?:|data:|blob:)/i.test(image) || image.startsWith('/')) {
    return image;
  }

  return `${environment.apiUrl}/plants/photos/${encodeURIComponent(image)}`;
}

export function toCatalogItem(dto: PlantCatalogItemDto): PlantCatalogItem {
  return {
    ...dto,
    image: toPlantImageUrl(dto.image),
    status: pickOneOf(dto.status, HEALTH_STATUSES) ?? 'Sin diagnóstico',
    category: pickOneOf(dto.category, CATEGORIES) ?? 'Vegetales',
  };
}

export function toPlantSheet(dto: PlantSheetDto): PlantSheetData {
  const { imageUrl, estado, sensor, ...rest } = dto;
  return {
    ...rest,
    imagenUrl: toPlantImageUrl(imageUrl),
    sensor: {
      conectado: sensor.conectado,
      idUnidad: sensor.idUnidad ?? undefined,
    },
    diagnostico: {
      estado,
      colorTema: ESTADO_COLOR[estado.trim().toLowerCase()] ?? 'gray',
    },
  };
}

export function toSeedSheet(dto: SeedSheetDto): SeedSheetData {
  const { imageUrl, environment, potType, ...rest } = dto;
  return {
    ...rest,
    imagenUrl: toPlantImageUrl(imageUrl),
    environment: pickOneOf(environment, ENVIRONMENTS),
    potType: potType ?? undefined,
  };
}

export function isSeedSheetDto(dto: PlantOrSeedSheetDto): dto is SeedSheetDto {
  return 'fechaSiembra' in dto;
}
