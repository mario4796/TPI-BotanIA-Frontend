import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ActiveOutbreak } from '../models/outbreak.model';

@Injectable({ providedIn: 'root' })
export class OutbreakApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/outbreaks`;

  getActiveOutbreaks(locationId?: string | null): Observable<ActiveOutbreak[]> {
    let params = new HttpParams();
    if (locationId) {
      params = params.set('locationId', locationId);
    }

    return this.http.get<ActiveOutbreak[]>(`${this.baseUrl}/active`, { params });
  }
}
