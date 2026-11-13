import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  PlantSummaryDto,
  PlantTaskDto,
  RecordWateringRequest,
  WateringResultDto,
} from '../models/plant.dto';
import {
  CreatePlantRequest,
  CreateSeedRequest,
  Plant,
  PlantCatalogItem,
  PlantComparisonDiagnosis,
  PlantRegistrationView,
  PlantSheetData,
  SeedSheetData,
  SeedlingMilestone,
  SeedlingSheetData,
} from '../models/plant.model';
import { PlantCatalogApiService } from './plant-catalog-api.service';
import { SeedlingApiService } from './seedling-api.service';
import { PlantCareApiService } from './plant-care-api.service';
import {
  PlantDiagnosisApiService,
  PlantPhotoTimelineEntry,
} from './plant-diagnosis-api.service';

export type { PlantPhotoTimelineEntry };

@Injectable({ providedIn: 'root' })
export class PlantApiService {
  private readonly catalogApi = inject(PlantCatalogApiService);
  private readonly seedlingApi = inject(SeedlingApiService);
  private readonly careApi = inject(PlantCareApiService);
  private readonly diagnosisApi = inject(PlantDiagnosisApiService);

  getPlants(locationId?: string): Observable<PlantCatalogItem[]> {
    return this.catalogApi.getPlants(locationId);
  }

  getPlantSummaries(): Observable<PlantSummaryDto[]> {
    return this.catalogApi.getPlantSummaries();
  }

  deletePlant(id: string): Observable<void> {
    return this.catalogApi.deletePlant(id);
  }

  archivePlant(id: string): Observable<void> {
    return this.catalogApi.archivePlant(id);
  }

  getSheetById(id: string): Observable<PlantSheetData | SeedSheetData | SeedlingSheetData> {
    return this.catalogApi.getSheetById(id);
  }

  getSeedSheetById(id: string): Observable<SeedSheetData> {
    return this.seedlingApi.getSeedSheetById(id);
  }

  getPlantRegistration(id: string): Observable<PlantRegistrationView | undefined> {
    return this.catalogApi.getPlantRegistration(id);
  }

  createPlant(request: CreatePlantRequest): Observable<Plant> {
    return this.catalogApi.createPlant(request);
  }

  createSeed(request: CreateSeedRequest): Observable<SeedSheetData> {
    return this.seedlingApi.createSeed(request);
  }

  diagnosePlantByPhotoComparison(id: string, photo: File): Observable<PlantComparisonDiagnosis> {
    return this.diagnosisApi.diagnosePlantByPhotoComparison(id, photo);
  }

  getPlantPhotoUrl(storageKey: string): string {
    return this.diagnosisApi.getPlantPhotoUrl(storageKey);
  }

  getPlantPhotoTimeline(id: string): Observable<PlantPhotoTimelineEntry[]> {
    return this.diagnosisApi.getPlantPhotoTimeline(id);
  }

  archivePlantPhoto(plantId: string, photoId: string): Observable<void> {
    return this.diagnosisApi.archivePlantPhoto(plantId, photoId);
  }

  deletePlantPhoto(plantId: string, photoId: string): Observable<void> {
    return this.diagnosisApi.deletePlantPhoto(plantId, photoId);
  }

  convertSeedToPlant(id: string): Observable<PlantCatalogItem> {
    return this.seedlingApi.convertSeedToPlant(id);
  }

  uploadSeedlingPhoto(id: string, photo: File): Observable<SeedlingSheetData> {
    return this.seedlingApi.uploadSeedlingPhoto(id, photo);
  }

  updateSeedlingProgress(
    id: string,
    completedMilestones: SeedlingMilestone[],
  ): Observable<SeedlingSheetData> {
    return this.seedlingApi.updateSeedlingProgress(id, completedMilestones);
  }

  transplantSeedling(id: string): Observable<void> {
    return this.seedlingApi.transplantSeedling(id);
  }

  completeDiagnosisTask(plantId: string, taskId: string): Observable<PlantTaskDto> {
    return this.careApi.completeDiagnosisTask(plantId, taskId);
  }

  recordWatering(id: string, request: RecordWateringRequest): Observable<WateringResultDto> {
    return this.careApi.recordWatering(id, request);
  }

  confirmSeedWatering(id: string): Observable<boolean> {
    return this.seedlingApi.confirmSeedWatering(id);
  }
}
