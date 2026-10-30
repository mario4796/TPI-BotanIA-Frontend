import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, of, switchMap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CreateLocationAreaRequest, LocationArea } from '../models/location-area.model';

@Injectable({ providedIn: 'root' })
export class LocationAreaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/locations`;

  getByLocation(locationId: string): Observable<LocationArea[]> {
    return this.http.get<LocationArea[]>(`${this.baseUrl}/${encodeURIComponent(locationId)}/areas`);
  }

  create(locationId: string, request: CreateLocationAreaRequest): Observable<LocationArea> {
    return this.http.post<LocationArea>(
      `${this.baseUrl}/${encodeURIComponent(locationId)}/areas`,
      request,
    );
  }

  ensure(locationId: string, name: string): Observable<LocationArea> {
    const trimmed = name.trim();
    const find = (areas: LocationArea[]) =>
      areas.find((area) => area.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase());
    return this.getByLocation(locationId).pipe(
      switchMap((areas) => {
        const existing = find(areas);
        return existing
          ? of(existing)
          : this.create(locationId, { name: trimmed }).pipe(
              // Another tab may have created this name after the initial lookup.
              catchError((error) =>
                this.getByLocation(locationId).pipe(
                  switchMap((latest) => {
                    const created = find(latest);
                    return created ? of(created) : throwError(() => error);
                  }),
                ),
              ),
            );
      }),
    );
  }
}
