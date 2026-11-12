import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { InterestItem } from '../models/interest.model';
import { PlantIdentificationResponse } from '../models/plant-identification.model';

@Injectable({ providedIn: 'root' })
export class InterestApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/interests`;

  getAll(): Observable<InterestItem[]> {
    return this.http.get<InterestItem[]>(this.endpoint);
  }

  getById(id: string): Observable<InterestItem> {
    return this.http.get<InterestItem>(`${this.endpoint}/${encodeURIComponent(id)}`);
  }

  create(result: PlantIdentificationResponse, photo: File | null): Observable<InterestItem> {
    const formData = new FormData();
    formData.append(
      'commonName',
      result.planta || result.fichaPlanta.nombreCientifico || 'Planta sin identificar',
    );
    if (result.fichaPlanta.nombreCientifico) {
      formData.append('scientificName', result.fichaPlanta.nombreCientifico);
    }
    if (result.fichaPlanta.tipoPlanta) {
      formData.append('category', result.fichaPlanta.tipoPlanta);
    }
    formData.append('analysisResult', JSON.stringify(result));
    if (photo) {
      formData.append('photo', photo);
    }
    return this.http.post<InterestItem>(this.endpoint, formData);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${encodeURIComponent(id)}`);
  }

  getPhotoUrl(storageKey: string): string {
    const normalizedStorageKey = storageKey.trim();
    if (/^https?:\/\//i.test(normalizedStorageKey)) {
      return normalizedStorageKey;
    }

    return `${environment.apiUrl}/plants/photos/${encodeURIComponent(normalizedStorageKey)}`;
  }
}
