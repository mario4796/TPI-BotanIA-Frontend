import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Order } from '../models/order.model';

export interface CheckoutRequest {
  items: Array<{ productId: string; quantity: number }>;
  address: string;
  postalCode: string;
}

export interface CheckoutResponse {
  orderId: string;
  initPoint: string;
}

export interface ShippingQuoteRequest {
  address: string;
  postalCode: string;
}

export interface ShippingQuote {
  available: boolean;
  cost: number | null;
  distanceKm: number | null;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class OrderApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/orders`;

  checkout(request: CheckoutRequest) {
    return this.http.post<CheckoutResponse>(`${this.endpoint}/checkout`, request);
  }

  getShippingQuote(request: ShippingQuoteRequest) {
    return this.http.post<ShippingQuote>(`${this.endpoint}/shipping-quote`, request);
  }

  getMyOrders() {
    return this.http.get<Order[]>(`${this.endpoint}/my-orders`);
  }
}
