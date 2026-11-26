import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../../core/http/api-error';
import { PlanEntitlementsStore } from '../../../core/plans/plan-entitlements.store';
import { PremiumActionService } from '../../../layouts/actions-premium-modal/actions-premium-modal';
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
  private readonly premiumAction = inject(PremiumActionService);

  readonly cart = inject(CartService);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly image = productImage;
  readonly isPremium = computed(() => this.planEntitlements?.isPremium() ?? false);

  ngOnInit(): void {
    this.planEntitlements?.refresh();
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getAll().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(
          apiErrorMessage(error, 'No pudimos cargar los productos. Intentá nuevamente.'),
        );
        this.loading.set(false);
      },
    });
  }

  addToCart(product: Product): void {
    this.cart.add(product);
  }

  openPremiumModal(): void {
    this.premiumAction.open({
      action: 'general',
      title: 'Ahorrá un 10% en toda la tienda con Premium',
      description:
        'Suscribite a BotanIA Premium y obtené 10% de descuento automático en sensores, kits de autoriego y accesorios, además de diagnósticos ilimitados y alertas por Telegram.',
      currentLabel: 'Descuento en tienda',
      currentValue: '0%',
      premiumValue: '10% OFF',
    });
  }
}
