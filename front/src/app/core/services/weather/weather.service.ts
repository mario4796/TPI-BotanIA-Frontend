import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { WeatherResponse } from './weather.models';

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(HttpClient);

  getByLocationId(locationId: string): Observable<WeatherResponse> {
    return this.http.get<WeatherResponse>(`${environment.apiUrl}/weather/locations/${locationId}`);
  }
}
