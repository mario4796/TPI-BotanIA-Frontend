import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CaregiverArea, CaregiverCareRequest } from '../models/travel-mode.models';

@Injectable({ providedIn: 'root' })
export class CaregiverService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');
  private readonly apiUrl = this.baseUrl.endsWith('/api')
    ? `${this.baseUrl}/caregiver`
    : `${this.baseUrl}/api/caregiver`;

  getGarden(token: string): Observable<CaregiverArea[]> {
    return this.http.get<CaregiverArea[]>(`${this.apiUrl}/${encodeURIComponent(token)}/garden`);
  }

  recordCare(
    token: string,
    plantId: string,
    taskType: 'water' | 'diagnosis' | string,
    body?: CaregiverCareRequest,
  ): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/${encodeURIComponent(token)}/plants/${encodeURIComponent(plantId)}/care/${encodeURIComponent(taskType)}`,
      body ?? {},
    );
  }
}
