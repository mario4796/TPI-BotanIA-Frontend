import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PlantComparisonDiagnosis } from '../models/plant.model';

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
export class PlantDiagnosisApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/plants`;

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
}
