import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, switchMap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  toCatalogItem,
  toSeedlingSheet,
  toSeedSheet,
} from '../mappers/plant.mapper';
import {
  PlantCatalogItemDto,
  SeedSheetDto,
  SeedlingSheetDto,
} from '../models/plant.dto';
import {
  CreateSeedRequest,
  PlantCatalogItem,
  SeedlingMilestone,
  SeedSheetData,
  SeedlingSheetData,
} from '../models/plant.model';

@Injectable({ providedIn: 'root' })
export class SeedlingApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/plants`;

  getSeedSheetById(id: string): Observable<SeedSheetData> {
    return this.http
      .get<SeedSheetDto>(`${this.baseUrl}/${encodeURIComponent(id)}/seed`)
      .pipe(map(toSeedSheet));
  }

  createSeed(request: CreateSeedRequest): Observable<SeedSheetData> {
    return this.http.post<SeedSheetDto>(`${this.baseUrl}/seeds`, request).pipe(map(toSeedSheet));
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

  confirmSeedWatering(id: string): Observable<boolean> {
    return this.http.post<boolean>(`${this.baseUrl}/${encodeURIComponent(id)}/watering`, null);
  }
}
