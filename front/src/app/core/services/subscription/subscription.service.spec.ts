import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { SubscriptionService, SubscriptionStatusResponse } from './subscription.service';

describe('SubscriptionService', () => {
  let service: SubscriptionService;
  let httpMock: HttpTestingController;
  let originalLocation: Location;

  beforeEach(() => {
    originalLocation = window.location;
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SubscriptionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('startCheckout solicita preferencia de suscripción y redirige a initPoint', async () => {
    const fakeLocation = { href: 'http://localhost:4200/' } as Location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: fakeLocation,
    });

    const promise = service.startCheckout();
    expect(service.isRedirecting()).toBe(true);
    expect(service.error()).toBeNull();

    // Ignora doble click mientras redirige
    await service.startCheckout();

    const req = httpMock.expectOne(`${environment.apiUrl}/subscriptions/checkout`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    req.flush({
      subscriptionId: 'sub-1',
      initPoint: 'https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=123',
    });

    await promise;
    expect(fakeLocation.href).toBe('https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=123');
  });

  it('startCheckout limpia isRedirecting y muestra error si falla el backend', async () => {
    const promise = service.startCheckout();
    expect(service.isRedirecting()).toBe(true);

    const req = httpMock.expectOne(`${environment.apiUrl}/subscriptions/checkout`);
    req.flush({ detail: 'Error de MP' }, { status: 500, statusText: 'Server Error' });

    await promise;
    expect(service.isRedirecting()).toBe(false);
    expect(service.error()).toBe('No pudimos iniciar el pago con Mercado Pago. Intentá nuevamente.');
  });

  it('loadMySubscription consulta /subscriptions/me y guarda el estado en signal', async () => {
    const payload: SubscriptionStatusResponse = {
      planTier: 'premium',
      isPremium: true,
      premiumExpiresAt: '2026-12-26T00:00:00Z',
      history: [
        {
          id: 'sub-1',
          planCode: 'premium_monthly',
          durationDays: 30,
          amount: 8000,
          status: 'approved',
          startsAt: '2026-11-26T00:00:00Z',
          expiresAt: '2026-12-26T00:00:00Z',
          createdAt: '2026-11-26T00:00:00Z',
        },
      ],
    };

    const promise = service.loadMySubscription();
    const req = httpMock.expectOne(`${environment.apiUrl}/subscriptions/me`);
    expect(req.request.method).toBe('GET');
    req.flush(payload);

    const res = await promise;
    expect(res).toEqual(payload);
    expect(service.status()).toEqual(payload);
  });
});
