import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SpeciesSuggestion } from '../models/species-suggestion.model';

@Injectable({ providedIn: 'root' })
export class SpeciesSearchService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/plants/species/search`;

  search(query: string): Observable<SpeciesSuggestion[]> {
    const params = new HttpParams().set('q', query.trim());
    return this.http.get<SpeciesSuggestion[]>(this.endpoint, { params });
  }
}
