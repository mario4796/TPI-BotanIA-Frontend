import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { toPlantTimeline } from '../mappers/plant-timeline.mapper';
import { PlantTimelineObservationDto, PlantTimelineResponse } from '../models/plant.dto';
import { PlantTimelineData, TimelineFilter } from '../models/plant.model';

@Injectable({ providedIn: 'root' })
export class PlantTimelineApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/plants`;

  getTimeline(plantId: string): Observable<PlantTimelineData> {
    return this.http
      .get<PlantTimelineResponse>(`${this.baseUrl}/${encodeURIComponent(plantId)}/timeline`)
      .pipe(map(toPlantTimeline));
  }

  exportTimelinePdf(plantId: string, filter: TimelineFilter = 'all'): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${encodeURIComponent(plantId)}/timeline/pdf`, {
      params: { filter },
      responseType: 'blob',
    });
  }

  addObservation(
    plantId: string,
    assessmentId: string,
    text: string,
  ): Observable<PlantTimelineObservationDto> {
    return this.http.post<PlantTimelineObservationDto>(
      `${this.baseUrl}/${encodeURIComponent(plantId)}/timeline/${encodeURIComponent(assessmentId)}/observations`,
      { text },
    );
  }
}
