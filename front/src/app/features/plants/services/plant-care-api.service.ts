import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  PlantTaskDto,
  RecordWateringRequest,
  WateringResultDto,
} from '../models/plant.dto';

@Injectable({ providedIn: 'root' })
export class PlantCareApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/plants`;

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
}
