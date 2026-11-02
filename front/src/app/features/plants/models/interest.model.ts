export interface InterestItem {
  id: string;
  commonName: string;
  scientificName: string | null;
  category: string | null;
  confidence: 'alta' | 'media' | 'baja' | string;
  habit: string | null;
  visualDiagnosis: string | null;
  waterDemand: 'baja' | 'media' | 'alta' | 'desconocida' | string;
  recommendedLight: string | null;
  recommendedSubstrate: string | null;
  wateringCriteria: string | null;
  warnings: string[];
  photoStorageKey: string | null;
  createdAt: string;
}
