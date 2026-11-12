import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthStore } from '../../auth/services/auth.store';
import {
  isSeedSheetDto,
  isSeedlingSheetDto,
  toCatalogItem,
  toPlantSheet,
  toSeedlingSheet,
  toSeedSheet,
} from '../mappers/plant.mapper';
import {
  CreatePlantTaskRequest,
  CreatedPlantDto,
  PlantTaskDto,
  PlantCatalogItemDto,
  PlantOrSeedSheetDto,
  PlantSummaryDto,
  RecordWateringRequest,
  SeedSheetDto,
  SeedlingSheetDto,
  WateringResultDto,
} from '../models/plant.dto';
import {
  CreatePlantRequest,
  CreateSeedRequest,
  Plant,
  PlantCatalogItem,
  PlantComparisonDiagnosis,
  PlantRegistrationView,
  SeedlingMilestone,
  PlantSheetData,
  SeedSheetData,
  SeedlingSheetData,
} from '../models/plant.model';

export interface PlantPhotoTimelineEntry {
  id: string;
  url: string;
  kind: string;
  altText: string;
  capturedAt: string;
  healthStatus:
    | 'healthy'
    | 'recovering'
    | 'stable'
    | 'mild_stress'
    | 'worsening'
    | 'critical'
    | 'unknown'
    | null;
  healthSummary: string | null;
}

@Injectable({ providedIn: 'root' })
export class PlantApiService {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly baseUrl = `${environment.apiUrl}/plants`;

  getPlants(locationId?: string): Observable<PlantCatalogItem[]> {
    const url = locationId
      ? `${this.baseUrl}?locationId=${encodeURIComponent(locationId)}`
      : this.baseUrl;
    return this.http
      .get<PlantCatalogItemDto[]>(url)
      .pipe(map((items) => items.map(toCatalogItem)));
  }

  getPlantSummaries(): Observable<PlantSummaryDto[]> {
    return this.http.get<PlantSummaryDto[]>(`${this.baseUrl}/summaries`);
  }

  deletePlant(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

  archivePlant(id: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${encodeURIComponent(id)}/archive`, null);
  }

  getSheetById(id: string): Observable<PlantSheetData | SeedSheetData | SeedlingSheetData> {
    return this.http
      .get<PlantOrSeedSheetDto>(`${this.baseUrl}/${encodeURIComponent(id)}`)
      .pipe(
        map((dto) =>
          isSeedSheetDto(dto)
            ? toSeedSheet(dto)
            : isSeedlingSheetDto(dto)
              ? toSeedlingSheet(dto)
              : toPlantSheet(dto),
        ),
      );
  }

  getSeedSheetById(id: string): Observable<SeedSheetData> {
    return this.http
      .get<SeedSheetDto>(`${this.baseUrl}/${encodeURIComponent(id)}/seed`)
      .pipe(map(toSeedSheet));
  }

  getPlantRegistration(id: string): Observable<PlantRegistrationView | undefined> {
    return this.getSheetById(id).pipe(
      map((sheet): PlantRegistrationView =>
        'acclimationStage' in sheet
          ? { kind: 'seedling', data: sheet }
          : 'fechaSiembra' in sheet
            ? { kind: 'seed', data: sheet }
            : { kind: 'plant', data: sheet },
      ),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          return of(undefined);
        }
        return throwError(() => error);
      }),
    );
  }

  createPlant(request: CreatePlantRequest): Observable<Plant> {
    const formData = new FormData();
    const fields: Record<string, string | number | undefined> = {
      ownerUserId: this.authStore.currentUser()?.id,
      name: request.name,
      commonName: request.commonName,
      scientificName: request.scientificName,
      category: request.category,
      lifecycleStage: request.lifecycleStage,
      environment: request.environment,
      potType: request.potType,
      potVolumeLiters: request.potVolumeLiters,
      acquiredAt: request.acquiredAt,
      notes: request.notes,
      locationId: request.locationId,
      locationAreaId: request.locationAreaId,
      locationName: request.locationName,
    };

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        formData.append(key, String(value));
      }
    }
    if (request.imageFile) {
      formData.append('photo', request.imageFile);
    }
    if (request.identificationResult) {
      formData.append('identificationResult', JSON.stringify(request.identificationResult));
    }

    return this.http.post<CreatedPlantDto>(this.baseUrl, formData).pipe(
      map((response) => ({
        id: response.id,
        ownerUserId: response.ownerUserId,
        speciesId: response.speciesId ?? undefined,
        locationId: response.locationId ?? undefined,
        locationName: response.locationName ?? undefined,
        name: response.name,
        lifecycleStage: response.lifecycleStage as Plant['lifecycleStage'],
        environment: response.environment as Plant['environment'],
        potType: response.potType ?? undefined,
        potVolumeLiters: response.potVolumeLiters ?? undefined,
        acquiredAt: response.acquiredAt ?? undefined,
        notes: response.notes ?? undefined,
        createdAt: response.createdAt,
        updatedAt: response.updatedAt,
      })),
    );
  }

  createSeed(request: CreateSeedRequest): Observable<SeedSheetData> {
    return this.http.post<SeedSheetDto>(`${this.baseUrl}/seeds`, request).pipe(map(toSeedSheet));
  }

  diagnosePlantByPhotoComparison(id: string, photo: File): Observable<PlantComparisonDiagnosis> {
    const formData = new FormData();
    formData.append('photo', photo);
    return this.http.post<PlantComparisonDiagnosis>(
      `${this.baseUrl}/${encodeURIComponent(id)}/diagnosis`,
      formData,
    );
  }

  getPlantPhotoUrl(storageKey: string): string {
    const normalizedStorageKey = storageKey.trim();
    if (/^https?:\/\//i.test(normalizedStorageKey)) {
      return normalizedStorageKey;
    }

    return `${this.baseUrl}/photos/${encodeURIComponent(normalizedStorageKey)}`;
  }

  getPlantPhotoTimeline(id: string): Observable<PlantPhotoTimelineEntry[]> {
    return this.http
      .get<{
        photos: {
          id: string;
          storageKey: string;
          kind: string;
          altText: string | null;
          capturedAt: string;
          healthStatus: PlantPhotoTimelineEntry['healthStatus'];
          healthSummary: string | null;
        }[];
      }>(
        `${this.baseUrl}/${encodeURIComponent(id)}/detail`,
      )
      .pipe(
        map(({ photos }) =>
          photos
            .slice()
            .reverse()
            .map((photo) => ({
              id: photo.id,
              url: this.getPlantPhotoUrl(photo.storageKey),
              kind: photo.kind,
              altText: photo.altText ?? 'Foto de seguimiento de la planta',
              capturedAt: photo.capturedAt,
              healthStatus: photo.healthStatus,
              healthSummary: photo.healthSummary,
            })),
        ),
      );
  }

  archivePlantPhoto(plantId: string, photoId: string): Observable<void> {
    return this.http.patch<void>(
      `${this.baseUrl}/${encodeURIComponent(plantId)}/photos/${encodeURIComponent(photoId)}/archive`,
      null,
    );
  }

  deletePlantPhoto(plantId: string, photoId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/${encodeURIComponent(plantId)}/photos/${encodeURIComponent(photoId)}`,
    );
  }

  convertSeedToPlant(id: string): Observable<PlantCatalogItem> {
    return this.http
      .post<PlantCatalogItemDto>(`${this.baseUrl}/seeds/${encodeURIComponent(id)}/convert`, null)
      .pipe(map(toCatalogItem));
  }

  uploadSeedlingPhoto(id: string, photo: File): Observable<SeedlingSheetData> {
    const formData = new FormData();
    formData.append('photo', photo);
    return this.http
      .post<SeedlingSheetDto>(`${this.baseUrl}/seeds/${encodeURIComponent(id)}/photos`, formData)
      .pipe(map(toSeedlingSheet));
  }

  updateSeedlingProgress(
    id: string,
    completedMilestones: SeedlingMilestone[],
  ): Observable<SeedlingSheetData> {
    const milestoneRoutes: Record<SeedlingMilestone, string> = {
      cotyledons: 'cotyledons',
      true_leaves: 'true-leaves',
      hardened_stem: 'hardened-stem',
    };
    const updates = (Object.keys(milestoneRoutes) as SeedlingMilestone[]).map((milestone) =>
      this.http.put<void>(
        `${this.baseUrl}/${encodeURIComponent(id)}/seedling-milestones/${milestoneRoutes[milestone]}`,
        { completed: completedMilestones.includes(milestone) },
      ),
    );

    return forkJoin(updates).pipe(
      switchMap(() =>
        this.http.get<SeedlingSheetDto>(`${this.baseUrl}/${encodeURIComponent(id)}`),
      ),
      map(toSeedlingSheet),
    );
  }

transplantSeedling(id: string): Observable<void> {
  return this.http.post<void>(`${this.baseUrl}/${encodeURIComponent(id)}/transplant`, {});
}

  

  completeDiagnosisTask(plantId: string, taskId: string): Observable<PlantTaskDto> {
    return this.http.post<PlantTaskDto>(
      `${this.baseUrl}/${encodeURIComponent(plantId)}/tasks/${encodeURIComponent(taskId)}/complete`,
      null,
    );
  }

  recordWatering(id: string, request: RecordWateringRequest): Observable<WateringResultDto> {
    return this.http.post<WateringResultDto>(
      `${this.baseUrl}/${encodeURIComponent(id)}/watering`,
      request,
    );
  }

  confirmSeedWatering(id: string): Observable<boolean> {
    return this.http.post<boolean>(`${this.baseUrl}/${encodeURIComponent(id)}/watering`, null);
  }
}
