import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, Observable, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { TravelModeDto, StartTravelModeRequest } from '../models/travel-mode.models';

@Injectable({ providedIn: 'root' })
export class TravelModeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');
  private readonly apiUrl = this.baseUrl.endsWith('/api')
    ? `${this.baseUrl}/travel-mode`
    : `${this.baseUrl}/api/travel-mode`;

  start(request: StartTravelModeRequest): Observable<TravelModeDto> {
    return this.http.post<TravelModeDto>(this.apiUrl, request, { withCredentials: true });
  }

  getActive(locationId: string): Observable<TravelModeDto | null> {
    return this.http.get<TravelModeDto>(`${this.apiUrl}/active`, {
      params: { locationId },
      withCredentials: true,
    }).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          return of(null);
        }
        return throwError(() => error);
      }),
    );
  }

  cancel(travelModeId: string): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/${encodeURIComponent(travelModeId)}/cancel`,
      {},
      { withCredentials: true },
    );
  }
}
