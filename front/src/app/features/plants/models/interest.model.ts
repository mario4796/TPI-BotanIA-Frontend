export interface InterestItem {
  id: string;
  commonName: string;
  scientificName: string | null;
  category: string | null;
  confidence: 'alta' | 'media' | 'baja';
  habit: string | null;
  visualDiagnosis: string | null;
  waterDemand: 'baja' | 'media' | 'alta' | 'desconocida';
  recommendedLight: string | null;
  recommendedSubstrate: string | null;
  wateringCriteria: string | null;
  warnings: string[];
  photoStorageKey: string | null;
  createdAt: string;
}
