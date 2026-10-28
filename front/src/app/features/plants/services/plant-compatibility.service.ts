import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { LocationAreaCompatibilityDto } from '../models/plant-compatibility.model';

@Injectable({ providedIn: 'root' })
export class PlantCompatibilityService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/plantcompatibility`;

  evaluateByScientificName(scientificName: string, locationId: string): Observable<LocationAreaCompatibilityDto[]> {
    const url = `${this.baseUrl}/species/${encodeURIComponent(scientificName)}`;

    return this.http.get<LocationAreaCompatibilityDto[]>(url, {
      params: { locationId },
    });
  }

  /**
   * Consulta directa por GUID de especie para cuando se conozca el identificador.
   */
  getBySpeciesId(speciesId: string): Observable<LocationAreaCompatibilityDto[]> {
    const url = `${this.baseUrl}/species/${encodeURIComponent(speciesId)}`;
    return this.http.get<LocationAreaCompatibilityDto[]>(url);
  }

}
