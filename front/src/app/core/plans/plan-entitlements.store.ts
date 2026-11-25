import { HttpClient, HttpParams } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../../features/auth/services/auth.store';
import { PlanEntitlements, PlanTier } from './plan-entitlements.model';

@Injectable({ providedIn: 'root' })
export class PlanEntitlementsStore {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly apiUrl = `${environment.apiUrl}/plans/me`;

  private readonly entitlementsSignal = signal<PlanEntitlements | null>(null);
  private readonly loadingSignal = signal(false);

  readonly entitlements = this.entitlementsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  readonly isPremium = computed(
    () => this.entitlementsSignal()?.isPremium ?? this.authStore.isPremium(),
  );

  readonly planTier = computed<PlanTier>(
    () => this.entitlementsSignal()?.planTier ?? (this.isPremium() ? 'premium' : 'freemium'),
  );

  readonly maxLocations = computed(
    () => this.entitlementsSignal()?.maxLocations ?? (this.isPremium() ? null : 1),
  );

  readonly storeDiscountPercent = computed(
    () => this.entitlementsSignal()?.storeDiscountPercent ?? (this.isPremium() ? 10 : 0),
  );

  readonly telegramAllowed = computed(
    () => this.entitlementsSignal()?.telegramEnabled ?? this.isPremium(),
  );

  readonly plantCompatibilityAllowed = computed(
    () => this.entitlementsSignal()?.plantCompatibilityEnabled ?? this.isPremium(),
  );

  readonly healthScans = computed(() => this.entitlementsSignal()?.healthScans ?? null);

  constructor() {
    effect(() => {
      if (!this.authStore.isAuthenticated()) {
        this.entitlementsSignal.set(null);
      }
    });
  }

  fetch(plantId?: string): Observable<PlanEntitlements> {
    let params = new HttpParams();
    if (plantId) {
      params = params.set('plantId', plantId);
    }

    this.loadingSignal.set(true);
    return this.http.get<PlanEntitlements>(this.apiUrl, { params }).pipe(
      tap({
        next: (summary) => {
          this.entitlementsSignal.set(summary);
          this.syncAuthStoreTier(summary.planTier);
          this.loadingSignal.set(false);
        },
        error: () => {
          this.loadingSignal.set(false);
        },
      }),
    );
  }

  refresh(plantId?: string): void {
    if (!this.authStore.isAuthenticated()) {
      this.entitlementsSignal.set(null);
      return;
    }

    this.fetch(plantId).subscribe({
      error: () => undefined,
    });
  }

  clear(): void {
    this.entitlementsSignal.set(null);
  }

  private syncAuthStoreTier(planTier: PlanTier): void {
    const user = this.authStore.currentUser();
    if (user && user.planTier !== planTier) {
      this.authStore.updateUser({
        ...user,
        planTier,
      });
    }
  }
}
