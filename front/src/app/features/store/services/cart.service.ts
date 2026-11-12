import { computed, Injectable, signal } from '@angular/core';
import { Product } from '../models/product.model';

export interface CartItem {
  product: Product;
  quantity: number;
}

const CART_KEY = 'botania.cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly itemsSignal = signal<CartItem[]>(this.load());
  readonly items = this.itemsSignal.asReadonly();
  readonly count = computed(() => this.items().reduce((total, item) => total + item.quantity, 0));
  readonly total = computed(() =>
    this.items().reduce((total, item) => total + item.product.price * item.quantity, 0),
  );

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
