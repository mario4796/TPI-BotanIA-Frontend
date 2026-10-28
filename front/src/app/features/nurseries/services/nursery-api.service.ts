import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { NearbyNurseries, NurseryReviews } from '../models/nursery.model';

@Injectable({ providedIn: 'root' })
export class NurseryApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/nurseries`;

  getNearby(locationId: string): Observable<NearbyNurseries> {
    const params = new HttpParams().set('locationId', locationId);
    return this.http.get<NearbyNurseries>(`${this.baseUrl}/nearby`, { params });
  }

  getReviews(nurseryId: string): Observable<NurseryReviews> {
    return this.http.get<NurseryReviews>(
      `${this.baseUrl}/${encodeURIComponent(nurseryId)}/reviews`,
    );
  }
}
