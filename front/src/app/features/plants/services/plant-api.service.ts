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
  SeedSheetDto,
} from '../models/plant.dto';
import {
  CreatePlantRequest,
  CreateSeedRequest,
  Plant,
  PlantCatalogItem,
  PlantRegistrationView,
  PlantSheetData,
  SeedSheetData,
  SeedlingSheetData,
} from '../models/plant.model';

@Injectable({ providedIn: 'root' })
export class PlantApiService {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly baseUrl = `${environment.apiUrl}/plants`;

  getPlants(): Observable<PlantCatalogItem[]> {
    return this.http
      .get<PlantCatalogItemDto[]>(this.baseUrl)
      .pipe(map((items) => items.map(toCatalogItem)));
  }

  getSheetById(
    id: string,
  ): Observable<PlantSheetData | SeedSheetData | SeedlingSheetData> {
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
      category: request.category ?? 'Otras',
      lifecycleStage: request.lifecycleStage,
      environment: request.environment,
      potType: request.potType,
      potVolumeLiters: request.potVolumeLiters,
      acquiredAt: request.acquiredAt,
      notes: request.notes,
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

  convertSeedToPlant(id: string): Observable<Plant> {
    return this.http.post<Plant>(`${this.baseUrl}/seeds/${encodeURIComponent(id)}/convert`, null);
  }
}
