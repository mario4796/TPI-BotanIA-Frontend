import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CartService } from '../services/cart.service';
import { OrderApiService } from '../../purchases/services/order-api.service';
import { Order } from '../../purchases/models/order.model';
import { Product, productImage } from '../models/product.model';
import { ProductApiService } from '../services/product-api.service';

@Component({
  imports: [CurrencyPipe, DatePipe, RouterLink],
  selector: 'app-store-checkout-result',
  templateUrl: './checkout-result.html',
  styleUrl: './checkout-result.css',
})
export class StoreCheckoutResult implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly cart = inject(CartService);
  private readonly ordersApi = inject(OrderApiService);
  private readonly productsApi = inject(ProductApiService);
  status = 'pending';
  title = 'Pago en proceso';
  message = 'Mercado Pago todavía está confirmando tu operación.';
  readonly loading = signal(false);
  readonly order = signal<Order | null>(null);
  readonly products = signal<Product[]>([]);
  readonly image = productImage;

  ngOnInit(): void {
    this.status = this.route.snapshot.paramMap.get('status') ?? 'pending';
    if (this.status === 'success') {
      this.cart.clear();
      this.title = '¡Gracias por tu compra!';
      this.message = 'Recibimos tu pago y estamos preparando tu pedido.';
      this.loadOrder();
    } else if (this.status === 'failure') {
      this.title = 'El pago no se completó';
      this.message = 'Podés revisar tu carrito e intentar nuevamente cuando quieras.';
    }
  }

  itemName(productId: string): string {
    return this.products().find((product) => product.id === productId)?.title ?? 'Producto BotanIA';
  }

  itemImage(productId: string): string {
    const product = this.products().find((item) => item.id === productId);
    return product ? this.image(product) : '/products/kit-botania.jpg';
  }

  statusLabel(status: string): string {
    return ({ pending: 'Pendiente', approved: 'Confirmada', rejected: 'Rechazada', shipped: 'Enviada' }[status] ?? status);
  }

  private loadOrder(): void {
    const orderId = this.route.snapshot.queryParamMap.get('orderId')
      ?? sessionStorage.getItem('botania:last-checkout-order-id');
    if (!orderId) return;

    this.loading.set(true);
    this.ordersApi.getMyOrders().subscribe({
      next: (orders) => {
        this.order.set(orders.find((item) => item.id === orderId) ?? null);
        this.loading.set(false);
        if (this.order()) {
          this.productsApi.getAll().subscribe({
            next: (products) => this.products.set(products),
          });
        }
      },
      error: () => this.loading.set(false),
    });
  }
}
