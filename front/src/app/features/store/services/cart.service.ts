import { computed, inject, Injectable, signal } from '@angular/core';
import { AuthStore } from '../../auth/services/auth.store';
import { calculateDiscountedUnitPrice } from '../../../core/plans/plan-entitlements.model';
import { PlanEntitlementsStore } from '../../../core/plans/plan-entitlements.store';
import { Product } from '../models/product.model';

export interface CartItem {
  product: Product;
  quantity: number;
}

const CART_KEY = 'botania.cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly authStore = inject(AuthStore, { optional: true });
  private readonly planEntitlements = inject(PlanEntitlementsStore, { optional: true });

  private readonly itemsSignal = signal<CartItem[]>(this.load());
  readonly items = this.itemsSignal.asReadonly();
  readonly discountPercent = computed(
    () => this.planEntitlements?.storeDiscountPercent() ?? (this.authStore?.isPremium?.() ? 10 : 0),
  );
  readonly isPremiumDiscountActive = computed(() => this.discountPercent() > 0);
  readonly count = computed(() => this.items().reduce((total, item) => total + item.quantity, 0));
  readonly subtotal = computed(() =>
    this.items().reduce((total, item) => total + item.product.price * item.quantity, 0),
  );
  readonly total = computed(() =>
    this.items().reduce(
      (total, item) => total + this.unitPriceFor(item.product.price) * item.quantity,
      0,
    ),
  );
  readonly discountAmount = computed(() =>
    Math.max(0, Math.round((this.subtotal() - this.total()) * 100) / 100),
  );

  unitPriceFor(price: number): number {
    return calculateDiscountedUnitPrice(price, this.discountPercent());
  }

  add(product: Product, quantity = 1): void {
    if (product.stock <= 0 || quantity <= 0) return;
    this.itemsSignal.update((items) => {
      const current = items.find((item) => item.product.id === product.id);
      if (!current) return [...items, { product, quantity: Math.min(quantity, product.stock) }];
      return items.map((item) =>
        item.product.id === product.id
          ? { ...item, product, quantity: Math.min(item.quantity + quantity, product.stock) }
          : item,
      );
    });
    this.persist();
  }

  increment(productId: string): void {
    const item = this.items().find((candidate) => candidate.product.id === productId);
    if (item) this.add(item.product);
  }

  decrement(productId: string): void {
    this.itemsSignal.update((items) =>
      items
        .map((item) =>
          item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item,
        )
        .filter((item) => item.quantity > 0),
    );
    this.persist();
  }

  remove(productId: string): void {
    this.itemsSignal.update((items) => items.filter((item) => item.product.id !== productId));
    this.persist();
  }

  clear(): void {
    this.itemsSignal.set([]);
    this.persist();
  }

  private load(): CartItem[] {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const value: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(value) ? (value as CartItem[]) : [];
    } catch {
      return [];
    }
  }

  private persist(): void {
    localStorage.setItem(CART_KEY, JSON.stringify(this.items()));
  }
}
