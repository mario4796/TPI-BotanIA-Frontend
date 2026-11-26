import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PremiumActionService } from '../../../layouts/actions-premium-modal/actions-premium-modal';
import { PlanEntitlementsStore } from '../plan-entitlements.store';
import { SubscriptionResult } from './subscription-result';

describe('SubscriptionResult', () => {
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('muestra bienvenida y refresca entitlements cuando status es success', async () => {
    vi.useFakeTimers();
    const refreshMock = vi.fn();
    const isPremiumSig = signal(true);

    await TestBed.configureTestingModule({
      imports: [SubscriptionResult],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ status: 'success' }),
              queryParamMap: convertToParamMap({}),
            },
          },
        },
        {
          provide: PlanEntitlementsStore,
          useValue: { isPremium: isPremiumSig, refresh: refreshMock },
        },
        {
          provide: PremiumActionService,
          useValue: { open: vi.fn(), close: vi.fn() },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SubscriptionResult);
    fixture.detectChanges();

    expect(fixture.componentInstance.status).toBe('success');
    expect(fixture.componentInstance.loading()).toBe(true);
    expect(refreshMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(800);
    fixture.detectChanges();

    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('¡Bienvenido a BotanIA Premium!');
    expect(fixture.nativeElement.textContent).toContain('Activo');
  });

  it('muestra error y permite reintentar cuando status es failure', async () => {
    const openMock = vi.fn();

    await TestBed.configureTestingModule({
      imports: [SubscriptionResult],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ status: 'failure' }),
              queryParamMap: convertToParamMap({}),
            },
          },
        },
        {
          provide: PlanEntitlementsStore,
          useValue: { isPremium: signal(false), refresh: vi.fn() },
        },
        {
          provide: PremiumActionService,
          useValue: { open: openMock, close: vi.fn() },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SubscriptionResult);
    fixture.detectChanges();

    expect(fixture.componentInstance.status).toBe('failure');
    expect(fixture.nativeElement.textContent).toContain('No se pudo completar la suscripción');

    const retryBtn = fixture.nativeElement.querySelector('button.primary-button') as HTMLButtonElement;
    retryBtn.click();
    expect(openMock).toHaveBeenCalledWith({ action: 'general' });
  });

  it('muestra estado pendiente y refresca entitlements por defecto', async () => {
    vi.useFakeTimers();
    const refreshMock = vi.fn();

    await TestBed.configureTestingModule({
      imports: [SubscriptionResult],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({}),
              queryParamMap: convertToParamMap({ status: 'pending' }),
            },
          },
        },
        {
          provide: PlanEntitlementsStore,
          useValue: { isPremium: signal(false), refresh: refreshMock },
        },
        {
          provide: PremiumActionService,
          useValue: { open: vi.fn(), close: vi.fn() },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SubscriptionResult);
    fixture.detectChanges();
    vi.advanceTimersByTime(800);
    fixture.detectChanges();

    expect(fixture.componentInstance.status).toBe('pending');
    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.textContent).toContain('Suscripción en proceso');
  });
});
