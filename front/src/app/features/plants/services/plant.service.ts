import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreatePlantTaskRequest,
  PlantTaskDto,
  RecordWateringRequest,
  PlantSummaryDto,
  WateringResultDto,
} from '../models/plant.dto';
import {
  CreatePlantRequest,
  CreateSeedRequest,
  EmergencyPlanData,
  Plant,
  PlantCatalogItem,
  PlantRegistrationView,
  PlantSheetData,
  PlantTimelineData,
  ProvisionalPlantData,
  SeedSheetData,
  SeedlingMilestone,
  SeedlingSheetData,
} from '../models/plant.model';
import { PlantCatalogApiService } from './plant-catalog-api.service';
import { SeedlingApiService } from './seedling-api.service';
import { PlantCareApiService } from './plant-care-api.service';
import { PlantDemoService } from './plant-demo.service';
import { PlantTimelineResponse, toPlantTimeline } from './plant-timeline.mapper';

@Injectable({ providedIn: 'root' })
export class PlantService {
  private readonly catalogApi = inject(PlantCatalogApiService);
  private readonly seedlingApi = inject(SeedlingApiService);
  private readonly careApi = inject(PlantCareApiService);
  private readonly demo = inject(PlantDemoService);
  private readonly http = inject(HttpClient);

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

  convertSeedToPlant(id: string): Observable<PlantCatalogItem> {
    return this.seedlingApi.convertSeedToPlant(id).pipe(tap(() => this.demo.markSeedConverted(id)));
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

  getProvisionalPlant(query: string): Observable<ProvisionalPlantData | undefined> {
    return this.demo.getProvisionalPlant(query);
  }

  identifyPlantFromPhoto(fileName: string): Observable<ProvisionalPlantData | undefined> {
    return this.demo.identifyPlantFromPhoto(fileName);
  }

  getPlantTimeline(id: string): Observable<PlantTimelineData | undefined> {
    return this.http
      .get<PlantTimelineResponse>(`${environment.apiUrl}/plants/${id}/timeline`)
      .pipe(map((response) => toPlantTimeline(response)));
  }

  getEmergencyPlan(id: string): Observable<EmergencyPlanData | undefined> {
    return this.demo.getEmergencyPlan(id);
  }

  addObservation(plantId: string, milestoneId: string, text: string): Observable<boolean> {
    return this.http
      .post(`${environment.apiUrl}/plants/${plantId}/timeline/${milestoneId}/observations`, { text })
      .pipe(map(() => true));
  }

  confirmSeedWatering(id: string): Observable<boolean> {
    return this.seedlingApi.confirmSeedWatering(id);
  }
}
