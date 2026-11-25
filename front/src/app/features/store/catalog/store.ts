import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlanEntitlementsStore } from '../../../core/plans/plan-entitlements.store';
import { CartWidget } from '../components/cart-widget/cart-widget';
import { Product, productImage } from '../models/product.model';
import { CartService } from '../services/cart.service';
import { ProductApiService } from '../services/product-api.service';

@Component({
  imports: [CurrencyPipe, RouterLink, CartWidget],
  selector: 'app-store',
  styleUrl: './store.css',
  templateUrl: './store.html',
})
export class Store implements OnInit {
  private readonly api = inject(ProductApiService);
  private readonly planEntitlements = inject(PlanEntitlementsStore, { optional: true });
  readonly cart = inject(CartService);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly image = productImage;

  ngOnInit(): void {
    this.planEntitlements?.refresh();
    this.api.getAll().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No pudimos cargar los productos. Intentá nuevamente.');
        this.loading.set(false);
      },
    });
  }

  addToCart(product: Product): void {
    this.cart.add(product);
  }
}
