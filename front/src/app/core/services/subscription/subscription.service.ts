import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
export interface SubscriptionCheckoutResponse {
  subscriptionId: string;
  initPoint: string;
}

export interface SubscriptionHistoryItem {
  id: string;
  planCode: string;
  durationDays: number;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  startsAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface SubscriptionStatusResponse {
  planTier: 'freemium' | 'premium';
  isPremium: boolean;
  premiumExpiresAt: string | null;
  history: SubscriptionHistoryItem[];
}

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/subscriptions`;

  readonly isRedirecting = signal(false);
  readonly error = signal<string | null>(null);
  readonly status = signal<SubscriptionStatusResponse | null>(null);

  async startCheckout(): Promise<void> {
    if (this.isRedirecting()) return;

    this.isRedirecting.set(true);
    this.error.set(null);

    try {
      const response = await firstValueFrom(
        this.http.post<SubscriptionCheckoutResponse>(`${this.baseUrl}/checkout`, {})
      );
      window.location.href = response.initPoint;
    } catch {
      this.isRedirecting.set(false);
      this.error.set('No pudimos iniciar el pago con Mercado Pago. Intentá nuevamente.');
    }
  }

  async loadMySubscription(): Promise<SubscriptionStatusResponse> {
    const res = await firstValueFrom(
      this.http.get<SubscriptionStatusResponse>(`${this.baseUrl}/me`)
    );
    this.status.set(res);
    return res;
  }
}