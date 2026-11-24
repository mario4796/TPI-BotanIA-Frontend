import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PlantIdentificationResponse } from '../models/plant-identification.model';

@Injectable({ providedIn: 'root' })
export class PlantIdentificationService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/plants`;

  analyze(photo: File, suggestedName?: string): Observable<PlantIdentificationResponse> {
    // El prompt y el conteo de tokens se manejan en el backend; esta llamada solo envía la foto y la sugerencia opcional.
    return this.sendAnalysis(`${this.endpoint}/analyze`, photo, suggestedName);
  }

  reidentify(photo: File): Observable<PlantIdentificationResponse> {
    // La segunda identificación usa Pl@ntNet; el backend mantiene la clave fuera del navegador.
    return this.sendAnalysis(`${this.endpoint}/analyze/reidentify`, photo);
  }

  completeSheet(commonName: string, scientificName?: string): Observable<PlantIdentificationResponse> {
    return this.http.post<PlantIdentificationResponse>(`${this.endpoint}/complete-sheet`, {
      commonName,
      scientificName,
    });
  }

  private sendAnalysis(
    endpoint: string,
    photo: File,
    suggestedName?: string,
  ): Observable<PlantIdentificationResponse> {
    const formData = new FormData();
    formData.append('photo', photo);
    if (suggestedName?.trim()) {
      formData.append('suggestedName', suggestedName.trim());
    }
    return this.http.post<PlantIdentificationResponse>(endpoint, formData);
  }
}
