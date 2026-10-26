import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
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
import { PlantApiService } from './plant-api.service';
import { PlantDemoService } from './plant-demo.service';

@Injectable({ providedIn: 'root' })
export class PlantService {
  private readonly api = inject(PlantApiService);
  private readonly demo = inject(PlantDemoService);

  getPlants(locationId?: string): Observable<PlantCatalogItem[]> {
    return this.api.getPlants(locationId);
  }

  deletePlant(id: string): Observable<void> {
    return this.api.deletePlant(id);
  }

  getSheetById(id: string): Observable<PlantSheetData | SeedSheetData | SeedlingSheetData> {
    return this.api.getSheetById(id);
  }

  getSeedSheetById(id: string): Observable<SeedSheetData> {
    return this.api.getSeedSheetById(id);
  }

  getPlantRegistration(id: string): Observable<PlantRegistrationView | undefined> {
    return this.api.getPlantRegistration(id);
  }

  createPlant(request: CreatePlantRequest): Observable<Plant> {
    return this.api.createPlant(request);
  }

  createSeed(request: CreateSeedRequest): Observable<SeedSheetData> {
    return this.api.createSeed(request);
  }

  convertSeedToPlant(id: string): Observable<PlantCatalogItem> {
    return this.api.convertSeedToPlant(id).pipe(tap(() => this.demo.markSeedConverted(id)));
  }

  uploadSeedlingPhoto(id: string, photo: File): Observable<SeedlingSheetData> {
    return this.api.uploadSeedlingPhoto(id, photo);
  }

  updateSeedlingProgress(
    id: string,
    completedMilestones: SeedlingMilestone[],
  ): Observable<SeedlingSheetData> {
    return this.api.updateSeedlingProgress(id, completedMilestones);
  }

  transplantSeedling(id: string): Observable<void> {
    return this.api.transplantSeedling(id);
  }

  getProvisionalPlant(query: string): Observable<ProvisionalPlantData | undefined> {
    return this.demo.getProvisionalPlant(query);
  }

  identifyPlantFromPhoto(fileName: string): Observable<ProvisionalPlantData | undefined> {
    return this.demo.identifyPlantFromPhoto(fileName);
  }

  getPlantTimeline(id: string): Observable<PlantTimelineData | undefined> {
    return this.demo.getPlantTimeline(id);
  }

  getEmergencyPlan(id: string): Observable<EmergencyPlanData | undefined> {
    return this.demo.getEmergencyPlan(id);
  }

  addObservation(plantId: string, milestoneId: string, text: string): Observable<boolean> {
    return this.demo.addObservation(plantId, milestoneId, text);
  }

  confirmSeedWatering(id: string): Observable<boolean> {
    return this.api.confirmSeedWatering(id);
  }
}
