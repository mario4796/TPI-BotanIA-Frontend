import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Product } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/products`;

  getAll() {
    return this.http.get<Product[]>(this.endpoint);
  }

  getById(id: string) {
    return this.http.get<Product>(`${this.endpoint}/${encodeURIComponent(id)}`);
  }
}
