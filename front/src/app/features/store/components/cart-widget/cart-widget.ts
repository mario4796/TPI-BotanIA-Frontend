import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { productImage } from '../../models/product.model';

@Component({
  selector: 'app-cart-widget',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './cart-widget.html',
  styleUrl: './cart-widget.css',
})
export class CartWidget {
  readonly cart = inject(CartService);
  private readonly router = inject(Router);
  readonly open = signal(false);
  readonly image = productImage;

  goToCheckout(): void {
    this.open.set(false);
    void this.router.navigate(['/tienda/checkout']);
  }
}
