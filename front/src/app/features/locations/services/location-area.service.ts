import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreateLocationAreaRequest,
  LocationArea,
} from '../models/location-area.model';

@Injectable({ providedIn: 'root' })
export class LocationAreaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/locations`;

  getByLocation(locationId: string): Observable<LocationArea[]> {
    return this.http.get<LocationArea[]>(
      `${this.baseUrl}/${encodeURIComponent(locationId)}/areas`,
    );
  }

  create(
    locationId: string,
    request: CreateLocationAreaRequest,
  ): Observable<LocationArea> {
    return this.http.post<LocationArea>(
      `${this.baseUrl}/${encodeURIComponent(locationId)}/areas`,
      request,
    );
  }
}
