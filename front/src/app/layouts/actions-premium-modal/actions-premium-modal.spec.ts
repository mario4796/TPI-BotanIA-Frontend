import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SubscriptionService } from '../../core/services/subscription/subscription.service';
import { PremiumActionModal, PremiumActionService } from './actions-premium-modal';

describe('PremiumActionModal', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('abre con los textos del beneficio indicado e inicia el checkout de suscripción', async () => {
    const startCheckout = vi.fn().mockResolvedValue(undefined);
    const isRedirecting = signal(false);
    const error = signal<string | null>(null);

    await TestBed.configureTestingModule({
      imports: [PremiumActionModal],
      providers: [
        {
          provide: SubscriptionService,
          useValue: { startCheckout, isRedirecting, error },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PremiumActionModal);
    const actionService = TestBed.inject(PremiumActionService);

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();

    actionService.open({ action: 'telegram' });
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(dialog.textContent).toContain('Telegram + Web');
    expect(dialog.textContent).toContain('Descubrir Premium · $8.000/mes');

    const ctaBtn = fixture.nativeElement.querySelector('.primary-cta') as HTMLButtonElement;
    ctaBtn.click();

    expect(startCheckout).toHaveBeenCalledTimes(1);
  });

  it('ejecuta callback personalizado y cierra el modal cuando onUpgrade está definido', async () => {
    const startCheckout = vi.fn();
    const customUpgrade = vi.fn();

    await TestBed.configureTestingModule({
      imports: [PremiumActionModal],
      providers: [
        {
          provide: SubscriptionService,
          useValue: {
            startCheckout,
            isRedirecting: signal(false),
            error: signal('No pudimos iniciar el pago'),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PremiumActionModal);
    const actionService = TestBed.inject(PremiumActionService);

    actionService.open({ action: 'compatibility', onUpgrade: customUpgrade });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No pudimos iniciar el pago');

    const ctaBtn = fixture.nativeElement.querySelector('.primary-cta') as HTMLButtonElement;
    ctaBtn.click();

    expect(customUpgrade).toHaveBeenCalledTimes(1);
    expect(startCheckout).not.toHaveBeenCalled();
    expect(actionService.isOpen()).toBe(false);
  });
});
