import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CreateLocationRequest, UpdateLocationRequest, UserLocation } from '../models/location.model';

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/locations`;

  getMine(): Observable<UserLocation[]> {
    return this.http.get<UserLocation[]>(this.baseUrl);
  }

  create(request: CreateLocationRequest): Observable<UserLocation> {
    return this.http.post<UserLocation>(this.baseUrl, request);
  }

  update(id: string, request: UpdateLocationRequest): Observable<UserLocation> {
    return this.http.put<UserLocation>(`${this.baseUrl}/${encodeURIComponent(id)}`, request);
  }

  setDefault(id: string): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/${encodeURIComponent(id)}/default`, null);
  }
}
