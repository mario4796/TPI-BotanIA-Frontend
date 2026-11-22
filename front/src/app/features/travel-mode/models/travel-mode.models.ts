// ==========================================
// Modelos del Dueño
// ==========================================
export interface StartTravelModeRequest {
  locationId: string;
  days: number;
}

export interface TravelModeDto {
  id: string;
  locationId: string;
  token: string;
  link: string;
  shareLink: string;
  startedAt: string;
  endsAt: string;
  revokedAt: string | null;
  isActive: boolean;
}

// ==========================================
// Modelos del Cuidador
// ==========================================
export interface CaregiverArea {
  id: string;
  locationId: string;
  name: string;
  areaType?: string | null;
  exposure?: string | null;
  plants: CaregiverPlant[];
}

export interface CaregiverPlant {
  id: string;
  name: string;
  scientificName?: string | null;
  category?: string | null;
  image?: string | null;
  nextWatering?: string | null;
  moisture?: number | null;
  status: string;
  lifecycleStage: string;
  tasks: PlantTaskItem[];
}

export interface PlantTaskItem {
  id: string;
  plantId: string;
  plantName: string;
  actionType: 'water' | 'diagnosis' | string;
  title: string;
  instructions?: string | null;
  status: 'pending' | 'completed' | 'skipped' | string;
  dueAt?: string | null;
}

export interface CaregiverCareRequest {
  taskId?: string | null;
  notes?: string | null;
}
