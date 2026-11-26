import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthStore } from '../../features/auth/services/auth.store';
import { environment } from '../../../environments/environment';
import { calculateDiscountedUnitPrice, PlanEntitlements } from './plan-entitlements.model';
import { PlanEntitlementsStore } from './plan-entitlements.store';

describe('PlanEntitlementsStore', () => {
  let store: PlanEntitlementsStore;
  let authStore: AuthStore;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), PlanEntitlementsStore, AuthStore],
    });
    authStore = TestBed.inject(AuthStore);
    store = TestBed.inject(PlanEntitlementsStore);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('sincroniza AuthStore cuando el plan cambia en el servidor', () => {
    authStore.setSession(
      {
        id: 'u1',
        email: 'user@botania.test',
        displayName: 'User',
        planTier: 'freemium',
        timeZone: 'America/Argentina/Buenos_Aires',
      },
      false,
    );

    const serverSummary: PlanEntitlements = {
      planTier: 'premium',
      isPremium: true,
      maxLocations: null,
      currentLocationsCount: 2,
      storeDiscountPercent: 10,
      telegramEnabled: true,
      plantCompatibilityEnabled: true,
      healthScans: {
        isUnlimited: true,
        monthlyUsed: 12,
        monthlyLimit: null,
        monthlyRemaining: null,
        plantUsed: null,
        plantLimit: null,
        plantRemaining: null,
        resetsAt: '2026-12-01T03:00:00Z',
      },
    };

    store.refresh();
    const req = httpMock.expectOne(`${environment.apiUrl}/plans/me`);
    expect(req.request.method).toBe('GET');
    req.flush(serverSummary);

    expect(store.isPremium()).toBe(true);
    expect(store.storeDiscountPercent()).toBe(10);
    expect(authStore.currentUser()?.planTier).toBe('premium');
  });

  it('calcula correctamente el 10% OFF redondeado a 2 decimales', () => {
    expect(calculateDiscountedUnitPrice(10000, 10)).toBe(9000);
    expect(calculateDiscountedUnitPrice(1999, 10)).toBe(1799.1);
    expect(calculateDiscountedUnitPrice(10000, 0)).toBe(10000);
  });
});
