import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, throwError } from 'rxjs';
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
  CreatedPlantDto,
  PlantCatalogItemDto,
  PlantOrSeedSheetDto,
  PlantSummaryDto,
} from '../models/plant.dto';
import {
  CreatePlantRequest,
  Plant,
  PlantCatalogItem,
  PlantRegistrationView,
  PlantSheetData,
  SeedSheetData,
  SeedlingSheetData,
} from '../models/plant.model';

@Injectable({ providedIn: 'root' })
export class PlantCatalogApiService {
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
    return this.http.patch<void>(`${this.baseUrl}/${encodeURIComponent(id)}/archive`, null);
  }

  uploadProfilePhoto(id: string, photo: File): Observable<void> {
  const formData = new FormData();
  formData.append('photo', photo);
  return this.http.post<void>(`${this.baseUrl}/${encodeURIComponent(id)}/photos`, formData);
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
}
