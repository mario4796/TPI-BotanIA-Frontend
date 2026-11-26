import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../../core/http/api-error';
import { PlanEntitlementsStore } from '../../../core/plans/plan-entitlements.store';
import { CartWidget } from '../components/cart-widget/cart-widget';
import { Product, productImage } from '../models/product.model';
import { CartService } from '../services/cart.service';
import { ProductApiService } from '../services/product-api.service';

@Component({
  imports: [CurrencyPipe, RouterLink, CartWidget],
  selector: 'app-product-detail',
  styleUrl: './product-detail.css',
  templateUrl: './product-detail.html',
})
export class ProductDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ProductApiService);
  private readonly planEntitlements = inject(PlanEntitlementsStore, { optional: true });
  readonly cart = inject(CartService);
  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly quantity = signal(1);
  readonly image = productImage;

  ngOnInit(): void {
    this.planEntitlements?.refresh();
    this.load();
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('No encontramos el producto solicitado.');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.api.getById(id).subscribe({
      next: (product) => {
        this.product.set(product);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(
          apiErrorMessage(error, 'No pudimos cargar el producto. Intentá nuevamente.'),
        );
        this.loading.set(false);
      },
    });
  }

  changeQuantity(delta: number): void {
    const product = this.product();
    if (!product) return;
    this.quantity.update((value) => Math.max(1, Math.min(product.stock, value + delta)));
  }

  addToCart(): void {
    const product = this.product();
    if (product) this.cart.add(product, this.quantity());
  }
}
