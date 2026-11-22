export interface ExposedPlant {
  plantId: string;
  plantName: string;
  exactSpeciesMatch: boolean;
}

export interface ActiveOutbreak {
  id: string;
  conditionCode: string;
  conditionName: string;
  conditionKind: 'fungal' | 'pest' | 'abiotic' | string;
  localityName: string;
  provinceName: string;
  affectedUsersCount: number;
  casesCount: number;
  primarySpeciesName: string | null;
  weatherContext: string | null;
  detectedAt: string;
  lastCaseAt: string;
  expiresAt: string;
  preventiveTips: string[];
  exposedPlants: ExposedPlant[];
}
