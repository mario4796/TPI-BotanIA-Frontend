import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PlanEntitlementsStore } from '../../../core/plans/plan-entitlements.store';
import { ProfileService } from '../../profile/services/profile.service';
import { UserProfile } from '../../profile/models/profile.model';
import { CartService } from '../services/cart.service';
import { OrderApiService, ShippingQuote } from '../../purchases/services/order-api.service';
import { productImage } from '../models/product.model';

@Component({
  imports: [CurrencyPipe, DecimalPipe, FormsModule, RouterLink],
  selector: 'app-store-checkout',
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class StoreCheckout implements OnInit {
  private readonly profileService = inject(ProfileService);
  private readonly planEntitlements = inject(PlanEntitlementsStore, { optional: true });
  private readonly orderApi = inject(OrderApiService);
  private readonly router = inject(Router);

  readonly cart = inject(CartService);
  readonly step = signal<1 | 2>(1);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly image = productImage;

  readonly profile = signal<UserProfile | null>(null);
  readonly phone = signal('');
  readonly address = signal('');
  readonly postalCode = signal('');
  readonly deliveryNote = signal('');
  readonly shippingQuote = signal<ShippingQuote | null>(null);
  readonly calculatingShipping = signal(false);

  ngOnInit(): void {
    if (this.cart.items().length === 0) {
      void this.router.navigate(['/tienda']);
      return;
    }

    this.planEntitlements?.refresh();
    this.profileService.getMe().subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.phone.set((profile.phone ?? '').trim());
      },
    });
  }

  next(): void {
    if (!this.phone().trim()) {
      this.error.set('Completá tu teléfono para continuar.');
      return;
    }

    if (!this.address().trim() || !this.postalCode().trim()) {
      this.error.set('Completá la dirección y el código postal para continuar.');
      return;
    }

    this.error.set(null);
    this.calculatingShipping.set(true);

    this.orderApi
      .getShippingQuote({
        address: this.address().trim(),
        postalCode: this.postalCode().trim(),
      })
      .subscribe({
        next: (quote) => {
          this.shippingQuote.set(quote);
          this.calculatingShipping.set(false);
          if (!quote.available) {
            this.error.set(quote.message);
            return;
          }
          this.step.set(2);
        },
        error: () => {
          this.calculatingShipping.set(false);
          this.error.set('No pudimos calcular el envío. Revisá los datos e intentá nuevamente.');
        },
      });
  }

  buy(): void {
    if (this.cart.items().length === 0) return;

    this.saving.set(true);
    this.error.set(null);

    this.orderApi
      .checkout({
        address: this.address().trim(),
        postalCode: this.postalCode().trim(),
        items: this.cart.items().map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      })
      .subscribe({
        next: (response) => {
          sessionStorage.setItem('botania:last-checkout-order-id', response.orderId);
          window.location.assign(response.initPoint);
        },
        error: () => {
          this.saving.set(false);
          this.error.set('No pudimos iniciar el pago. Revisá tu carrito e intentá nuevamente.');
        },
      });
  }
}