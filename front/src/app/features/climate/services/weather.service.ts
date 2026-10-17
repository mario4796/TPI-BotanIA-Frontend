import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PlantClimateImpact, WeatherResponse } from '../models/weather.model';

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(HttpClient);

  getByLocationId(locationId: string): Observable<WeatherResponse> {
    return this.http.get<WeatherResponse>(`${environment.apiUrl}/weather/locations/${locationId}`);
  }

  getPlantImpactsByLocationId(locationId: string): Observable<PlantClimateImpact[]> {
    return this.http.get<PlantClimateImpact[]>(
      `${environment.apiUrl}/weather/locations/${locationId}/plant-impacts`,
    );
  }
}
