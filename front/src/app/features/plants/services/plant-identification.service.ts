import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface PlantIdentificationResponse {
  planta: string | null;
  confianza: 'alta' | 'media' | 'baja';
  advertencias: string[];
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
  private readonly endpoint = `${environment.apiUrl}/plants/analyze`;

  analyze(photo: File): Observable<PlantIdentificationResponse> {
    const formData = new FormData();
    formData.append('photo', photo);
    return this.http.post<PlantIdentificationResponse>(this.endpoint, formData);
  }
}
