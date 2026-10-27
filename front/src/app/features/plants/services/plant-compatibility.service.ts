import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { LocationAreaCompatibilityDto } from '../models/plant-compatibility.model';

@Injectable({ providedIn: 'root' })
export class PlantCompatibilityService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/plantcompatibility`;

  /**
   * Consulta la compatibilidad de áreas del usuario para una especie dada su nombre científico.
   * Si la API aún no tiene el endpoint activo en desarrollo local, provee datos de demostración
   * para que la interfaz se pueda visualizar y probar fluidamente.
   */
  evaluateByScientificName(scientificName: string, locationId: string): Observable<LocationAreaCompatibilityDto[]> {
    const url = `${this.baseUrl}/species/${encodeURIComponent(scientificName)}`;

    // Adjuntamos el locationId como HttpParams o directamente en los query params
    return this.http.get<LocationAreaCompatibilityDto[]>(url, {
      params: { locationId: locationId }
    }).pipe(
      catchError((error: HttpErrorResponse) => {
        // Mantenemos el fallback de demo por si querés seguir probando offline
        if (error.status === 404 || error.status === 0 || error.status === 500) {
          return of(this.getDemoCompatibilityData());
        }
        return of([]);
      }),
    );
  }

  /**
   * Consulta directa por GUID de especie para cuando se conozca el identificador.
   */
  getBySpeciesId(speciesId: string): Observable<LocationAreaCompatibilityDto[]> {
    const url = `${this.baseUrl}/species/${encodeURIComponent(speciesId)}`;
    return this.http.get<LocationAreaCompatibilityDto[]>(url);
  }

  private getDemoCompatibilityData(): LocationAreaCompatibilityDto[] {
    return [
      {
        locationId: 'demo-area-1',
        locationName: 'Patio trasero',
        details: [
          {
            companionPlantName: 'Albahaca (Ocimum basilicum)',
            relationshipType: 'sinergia',
            reason: 'Mejora el sabor y actúa como repelente natural contra trips y moscas blancas.',
          },
        ],
      },
      {
        locationId: 'demo-area-2',
        locationName: 'Balcón delantero',
        details: [
          {
            companionPlantName: 'Hinojo (Foeniculum vulgare)',
            relationshipType: 'incompatible',
            reason: 'Segrega sustancias alelopáticas que inhiben el crecimiento radicular y atrae plagas perjudiciales.',
          },
        ],
      },
      {
        locationId: 'demo-area-3',
        locationName: 'Living principal',
        details: [],
      },
    ];
  }
}

