import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Locality, Province } from '../models/location.model';

@Injectable({ providedIn: 'root' })
export class GeographyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/geography`;

  getProvinces(): Observable<Province[]> {
    return this.http.get<Province[]>(`${this.baseUrl}/provinces`);
  }

  getLocalities(provinceId: string): Observable<Locality[]> {
    return this.http.get<Locality[]>(
      `${this.baseUrl}/provinces/${encodeURIComponent(provinceId)}/localities`,
    );
  }
}
