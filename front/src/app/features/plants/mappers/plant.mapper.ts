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

function formatWateringHours(milliseconds: number, overdue = false): string {
  const hours = Math.max(1, Math.ceil(Math.abs(milliseconds) / 3_600_000));
  const unit = hours === 1 ? 'h' : 'hs';
  return overdue ? `Vencido hace ${hours} ${unit}` : `En ${hours} ${unit}`;
}

function hoursUntilEndOfToday(now: Date): number {
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return endOfToday.getTime() - now.getTime();
}

function formatNextWatering(value: string): string {
  const rawValue = value.trim();
  const now = new Date();
  const relativeHours = /^(?:en\s+)?~?(\d+)\s+horas?$/i.exec(rawValue);
  if (relativeHours) {
    const hours = Number(relativeHours[1]);
    return hours === 0 ? 'Ahora' : `En ${hours} ${hours === 1 ? 'h' : 'hs'}`;
  }

  const overdueHours = /^(?:hace|vencido hace)\s+(\d+)\s+horas?$/i.exec(rawValue);
  if (overdueHours) {
    const hours = Number(overdueHours[1]);
    return hours === 0 ? 'Ahora' : `Vencido hace ${hours} ${hours === 1 ? 'h' : 'hs'}`;
  }

  const relativeDate = /^(?:en\s+)?(\d+)\s+d[ií]as?$/i.exec(rawValue);
  if (relativeDate) {
    const days = Number(relativeDate[1]);
    return days === 0
      ? formatWateringHours(hoursUntilEndOfToday(now))
      : `En ${days} ${days === 1 ? 'día' : 'días'}`;
  }
  if (/^hoy$/i.test(rawValue)) return formatWateringHours(hoursUntilEndOfToday(now));
  if (/^ahora$/i.test(rawValue)) return 'Ahora';

  const overdueDate = /^hace\s+(\d+)\s+d[ií]as?$/i.exec(rawValue);
  if (overdueDate) {
    const days = Number(overdueDate[1]);
    return `Vencido hace ${days} ${days === 1 ? 'día' : 'días'}`;
  }

  const dateParts =
    /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(rawValue) ??
    /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawValue);
  if (!dateParts) {
    if (!rawValue.includes('T')) return rawValue;

    const dueAt = new Date(rawValue);
    if (Number.isNaN(dueAt.getTime())) return rawValue;

    const millisecondsUntilWatering = dueAt.getTime() - now.getTime();
    if (Math.abs(millisecondsUntilWatering) < 86_400_000) {
      if (millisecondsUntilWatering === 0) return 'Ahora';
      return formatWateringHours(millisecondsUntilWatering, millisecondsUntilWatering < 0);
    }

    const days = Math.ceil(Math.abs(millisecondsUntilWatering) / 86_400_000);
    return millisecondsUntilWatering > 0
      ? `En ${days} ${days === 1 ? 'día' : 'días'}`
      : `Vencido hace ${days} ${days === 1 ? 'día' : 'días'}`;
  }

  const [first, second, third] = dateParts.slice(1).map(Number);
  const isIsoDate = dateParts[1].length === 4;
  const year = isIsoDate ? first : third;
  const month = second;
  const day = isIsoDate ? third : first;
  const parsedDate = new Date(year, month - 1, day);
  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    return rawValue;
  }

  const dueDay = Date.UTC(year, month - 1, day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const daysUntilWatering = Math.round((dueDay - today) / 86_400_000);

  if (daysUntilWatering === 0) return formatWateringHours(hoursUntilEndOfToday(now));
  if (daysUntilWatering > 0) {
    return `En ${daysUntilWatering} ${daysUntilWatering === 1 ? 'día' : 'días'}`;
  }

  const overdueDays = Math.abs(daysUntilWatering);
  return `Vencido hace ${overdueDays} ${overdueDays === 1 ? 'día' : 'días'}`;
}

export function toCatalogItem(dto: PlantCatalogItemDto): PlantCatalogItem {
  return {
    ...dto,
    image: toPlantImageUrl(dto.image),
    nextWatering: formatNextWatering(dto.nextWatering),
    status: pickOneOf(dto.status, HEALTH_STATUSES) ?? 'Sin diagnóstico',
    category: pickOneOf(dto.category, CATEGORIES) ?? 'Vegetales',
    lifecycleStage: dto.lifecycleStage || 'mature',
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
  const { imageUrl, completedMilestones, calendario, desarrolloSeedling, ...rest } = dto;
  const image = imageUrl?.trim();
  const milestones = desarrolloSeedling
    ? [
        ...(desarrolloSeedling.cotyledonsUnfolded ? (['cotyledons'] as const) : []),
        ...(desarrolloSeedling.trueLeavesAppeared ? (['true_leaves'] as const) : []),
        ...(desarrolloSeedling.stemHardened ? (['hardened_stem'] as const) : []),
      ]
    : (completedMilestones ?? []);
  const acclimationStage = milestones.includes('hardened_stem')
    ? 'hardened_stem'
    : milestones.includes('true_leaves')
      ? 'true_leaves'
      : rest.acclimationStage;

  return {
    ...rest,
    image:
      image && image !== 'demo/plants/default.jpg'
        ? toPlantImageUrl(image)
        : '/plants/seedling.png',
    acclimationStage,
    completedMilestones: milestones,
    development: desarrolloSeedling ?? {
      cotyledonsUnfolded: milestones.includes('cotyledons'),
      trueLeavesAppeared: milestones.includes('true_leaves'),
      stemHardened: milestones.includes('hardened_stem'),
      daysUntilAcclimationComplete: null,
      transplantedAt: null,
    },
    calendario: calendario ?? [], // <-- Fallback seguro
  };
}

export function isSeedSheetDto(dto: PlantOrSeedSheetDto): dto is SeedSheetDto {
  return 'fechaSiembra' in dto;
}

export function isSeedlingSheetDto(dto: PlantOrSeedSheetDto): dto is SeedlingSheetDto {
  return 'acclimationStage' in dto;
}
