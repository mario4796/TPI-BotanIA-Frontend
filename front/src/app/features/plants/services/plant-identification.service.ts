import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface PlantIdentificationResponse {
  planta: string | null;
  confianza: 'alta' | 'media' | 'baja';
  advertencias: string[];
  habito: string | null;
  diagnosticoVisual: string | null;
  fichaPlanta: {
    nombreCientifico: string | null;
    tipoPlanta: string | null;
    demandaAgua: 'baja' | 'media' | 'alta' | 'desconocida';
    luzRecomendada: string | null;
    sustratoRecomendado: string | null;
    criterioRiego: string | null;
  };
}

@Injectable({ providedIn: 'root' })
export class PlantIdentificationService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/plants`;

  analyze(photo: File, suggestedName?: string): Observable<PlantIdentificationResponse> {
    // El prompt y el conteo de tokens se manejan en el backend; esta llamada solo envía la foto y la sugerencia opcional.
    return this.sendAnalysis(`${this.endpoint}/analyze`, photo, suggestedName);
  }

  reidentify(photo: File, suggestedName?: string): Observable<PlantIdentificationResponse> {
    // El consumo de tokens de la reidentificación depende del prompt y modelo usados por el backend.
    return this.sendAnalysis(`${this.endpoint}/analyze/reidentify`, photo, suggestedName);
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
