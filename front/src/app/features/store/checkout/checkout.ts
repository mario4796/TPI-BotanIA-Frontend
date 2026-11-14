import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ProfileService } from '../../profile/services/profile.service';
import { UserProfile } from '../../profile/models/profile.model';
import { CartService } from '../services/cart.service';
import { OrderApiService } from '../../purchases/services/order-api.service';
import { productImage } from '../models/product.model';

@Component({
  imports: [CurrencyPipe, FormsModule, RouterLink],
  selector: 'app-store-checkout',
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class StoreCheckout implements OnInit {
  private readonly profileService = inject(ProfileService);
  private readonly orderApi = inject(OrderApiService);
  private readonly router = inject(Router);
  readonly cart = inject(CartService);

  readonly step = signal<1 | 2>(1);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly image = productImage;

  readonly profile = signal<UserProfile | null>(null);
  readonly address = signal('');
  readonly postalCode = signal('');
  readonly deliveryNote = signal('');

  ngOnInit(): void {
   if (this.cart.items().length === 0) {
     void this.router.navigate(['/tienda']);
     return;
  }

  this.profileService.getMe().subscribe({
    next: (profile) => {
      this.profile.set(profile);
      this.address.set(profile.locationName ?? '');
    },
  });
}

  next(): void {
    if (!this.address().trim() || !this.postalCode().trim()) {
      this.error.set('Completá la dirección y el código postal para continuar.');
      return;
    }
    this.error.set(null);
    this.step.set(2);
  }

  buy(): void {
    if (this.cart.items().length === 0) return;
    this.saving.set(true);
    this.error.set(null);

    this.orderApi
      .checkout({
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