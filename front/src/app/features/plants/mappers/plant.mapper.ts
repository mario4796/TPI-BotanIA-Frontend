import {
  PlantCatalogItem,
  PlantCategory,
  PlantEnvironment,
  PlantHealthStatus,
  PlantSheetData,
  SeedSheetData,
  SeedlingSheetData,
} from '../models/plant.model';
import {
  PlantCatalogItemDto,
  PlantOrSeedSheetDto,
  PlantSheetDto,
  SeedSheetDto,
  SeedlingSheetDto,
} from '../models/plant.dto';
import { environment } from '../../../../environments/environment';

const HEALTH_STATUSES: readonly PlantHealthStatus[] = [
  'Saludable',
  'Recuperándose',
  'Estable',
  'Atender',
  'Empeorando',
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
  healthy: 'lime',
  saludable: 'lime',
  recovering: 'lime',
  'recuperándose': 'lime',
  stable: 'gray',
  estable: 'gray',
  thirsty: 'amber',
  atender: 'amber',
  worsening: 'amber',
  empeorando: 'amber',
  sick: 'alert',
  critical: 'alert',
  'crítico': 'alert',
};

function mockedRecommendations(dto: PlantSheetDto): PlantSheetData['recomendaciones'] {
  return [
    {
      title: 'Revisá el sustrato antes de regar',
      description:
        dto.humedad.actual === null
          ? 'Todavía no hay una medición de humedad para esta planta.'
          : `La medición simulada es ${dto.humedad.actual}%. Contrastala con el estado real del sustrato antes de actuar.`,
    },
    {
      title: 'Próximo cuidado registrado',
      description: 'No hay una fertilización programada para esta planta.',
    },
  ];
}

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
    recomendaciones: dto.recomendaciones.length ? dto.recomendaciones : mockedRecommendations(dto),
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
  const { imageUrl, environment, potType, calendario, ...rest } = dto;
  const image = imageUrl?.trim();
  return {
    ...rest,
    imagenUrl:
      image && image !== 'demo/plants/default.jpg'
        ? toPlantImageUrl(image)
        : '/plants/seedling.png',
    environment: pickOneOf(environment, ENVIRONMENTS),
    potType: potType ?? undefined,
    calendario: calendario ?? [], // <-- Fallback seguro
  };
}

export function toSeedlingSheet(dto: SeedlingSheetDto): SeedlingSheetData {
  const { imageUrl, completedMilestones, calendario, ...rest } = dto;
  const image = imageUrl?.trim();
  return {
    ...rest,
    image:
      image && image !== 'demo/plants/default.jpg'
        ? toPlantImageUrl(image)
        : '/plants/seedling.png',
    completedMilestones: completedMilestones ?? [],
    calendario: calendario ?? [], // <-- Fallback seguro
  };
}

export function isSeedSheetDto(dto: PlantOrSeedSheetDto): dto is SeedSheetDto {
  return 'fechaSiembra' in dto;
}

export function isSeedlingSheetDto(dto: PlantOrSeedSheetDto): dto is SeedlingSheetDto {
  return 'acclimationStage' in dto;
}
