import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthStore } from '../../auth/services/auth.store';
import { PlanEntitlementsStore } from '../../../core/plans/plan-entitlements.store';
import { Product } from '../models/product.model';
import { CartService } from './cart.service';

describe('CartService', () => {
  const sampleProduct: Product = {
    id: 'prod-1',
    title: 'Kit BotanIA',
    description: 'Sensor Wi-Fi',
    price: 10000,
    stock: 5,
    createdAt: '2026-11-24T00:00:00Z',
    images: [],
  };

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('no aplica descuento cuando el plan es freemium', () => {
    TestBed.configureTestingModule({
      providers: [
        CartService,
        { provide: AuthStore, useValue: { isPremium: signal(false) } },
        { provide: PlanEntitlementsStore, useValue: { storeDiscountPercent: signal(0) } },
      ],
    });

    const cart = TestBed.inject(CartService);
    cart.add(sampleProduct, 2);

    expect(cart.isPremiumDiscountActive()).toBe(false);
    expect(cart.subtotal()).toBe(20000);
    expect(cart.discountAmount()).toBe(0);
    expect(cart.total()).toBe(20000);
  });

  it('aplica 10% OFF a todos los productos cuando el usuario es premium', () => {
    TestBed.configureTestingModule({
      providers: [
        CartService,
        { provide: AuthStore, useValue: { isPremium: signal(true) } },
        { provide: PlanEntitlementsStore, useValue: { storeDiscountPercent: signal(10) } },
      ],
    });

    const cart = TestBed.inject(CartService);
    cart.add(sampleProduct, 2);

    expect(cart.isPremiumDiscountActive()).toBe(true);
    expect(cart.unitPriceFor(10000)).toBe(9000);
    expect(cart.subtotal()).toBe(20000);
    expect(cart.discountAmount()).toBe(2000);
    expect(cart.total()).toBe(18000);
  });
});
