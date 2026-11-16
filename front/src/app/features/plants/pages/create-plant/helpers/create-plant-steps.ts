import { LocationArea } from '../../../../locations/models/location-area.model';
import {
  CreatePlantRequest,
  CreateSeedRequest,
} from '../../../models/plant.model';
import { PlantIdentificationResponse } from '../../../models/plant-identification.model';
import type { Environment, IdentificationMethod, RegisterType } from '../create-plant.store';

export const SUGGESTED_AREAS = ['Balcón', 'Patio', 'Living', 'Cocina', 'Galería'];

export function buildAreaOptions(locationAreas: LocationArea[]) {
  return [
    ...locationAreas,
    ...SUGGESTED_AREAS.filter(
      (name) =>
        !locationAreas.some(
          (area) => area.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
        ),
    ).map((name) => ({ name })),
    { name: 'Agregar ambiente…', value: '__new__' },
  ].map((area) => ({ ...area, value: 'value' in area ? area.value : area.name }));
}

export function cleanAreaDisplayName(name: string): string {
  return name.replace(/\s*[-–—]\s*(sinergia|conflicto|neutral)\s*$/i, '').trim();
}

export function getEnvironmentIllustration(cultivationRaw: string) {
  const cultivation = cultivationRaw.toLowerCase();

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
}

export function buildCreatePlantStepConfig(params: {
  registerType: RegisterType;
  revision: boolean;
  identificationMethod: IdentificationMethod;
  environment: Environment;
  room: string;
  savingArea: boolean;
}) {
  const isSeed = params.registerType === 'seed';
  const envBlocked = !params.environment || !params.room || params.savingArea;

  return {
    list: [
      { id: 'type', label: 'Tipo', value: 1, disabled: false },
      { id: 'ident', label: 'Identificación', value: 2, disabled: !params.registerType },
      ...(!isSeed
        ? [{ id: 'review', label: 'Revisión', value: 3, disabled: !params.revision }]
        : []),
      {
        id: 'env',
        label: 'Entorno',
        value: isSeed ? 3 : 4,
        disabled: !params.identificationMethod,
      },
      { id: 'compat', label: 'Compatibilidad', value: isSeed ? 4 : 5, disabled: envBlocked },
      { id: 'conf', label: 'Confirmación', value: isSeed ? 5 : 6, disabled: envBlocked },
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
}

export function buildCreateSeedPayload(params: {
  customName: string;
  commonName: string;
  scientificName: string;
  locationId: string;
  room: string;
  locationAreas: LocationArea[];
  environment: Exclude<Environment, null>;
  potType: string;
  acquiredAt?: string;
  notes: string;
  quantity: number;
}): CreateSeedRequest {
  return {
    commonName: params.customName.trim() || params.commonName.trim() || 'Semilla sin identificar',
    scientificName: params.scientificName.trim() || 'Sin identificar',
    locationId: params.locationId,
    locationName: params.room,
    environment: params.environment,
    potType: params.potType,
    imageUrl: '/plants/seedling.png',
    acquiredAt: params.acquiredAt,
    notes: params.notes.trim() || undefined,
    quantity: Math.max(1, Number(params.quantity) || 1),
    locationAreaId: params.locationAreas.find((area) => area.name === params.room)?.id,
  };
}

export function buildCreatePlantPayload(params: {
  customName: string;
  commonName: string;
  scientificName: string;
  locationId: string;
  room: string;
  locationAreas: LocationArea[];
  environment: Exclude<Environment, null>;
  potType: string;
  acquiredAt?: string;
  notes: string;
  imageFile?: File;
  identificationMethod: IdentificationMethod;
  analysisResult: PlantIdentificationResponse | null;
}): CreatePlantRequest {
  return {
    name: params.customName.trim() || params.commonName.trim() || 'Planta sin nombre',
    lifecycleStage: 'juvenile',
    environment: params.environment,
    potType: params.potType,
    acquiredAt: params.acquiredAt,
    notes: params.notes.trim() || undefined,
    category: params.analysisResult?.fichaPlanta.tipoPlanta ?? undefined,
    commonName: params.commonName.trim() || params.customName.trim() || 'Planta sin identificar',
    scientificName: params.scientificName.trim(),
    locationId: params.locationId,
    locationAreaId: params.locationAreas.find((area) => area.name === params.room)?.id,
    locationName: params.room,
    imageFile: params.imageFile,
    identificationResult:
      params.identificationMethod === 'ai' ? (params.analysisResult ?? undefined) : undefined,
  };
}
