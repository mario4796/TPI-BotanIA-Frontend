import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Order } from '../purchases/models/order.model';
import { Product, productImage } from '../store/models/product.model';
import { OrderApiService } from '../purchases/services/order-api.service';
import { ProductApiService } from '../store/services/product-api.service';

interface PurchaseView extends Order {
  itemDetails: Array<{ name: string; image: string; quantity: number; unitPrice: number }>;
}

@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  selector: 'app-purchases',
  templateUrl: './purchases.html',
  styleUrl: './purchases.css',
})
export class Purchases implements OnInit {
  private readonly ordersApi = inject(OrderApiService);
  private readonly productsApi = inject(ProductApiService);
  readonly orders = signal<PurchaseView[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly image = productImage;

  ngOnInit(): void {
    forkJoin({
      orders: this.ordersApi.getMyOrders(),
      products: this.productsApi.getAll(),
    }).subscribe({
      next: ({ orders, products }) => {
        const byId = new Map(products.map((product) => [product.id, product]));
        this.orders.set(orders.map((order) => this.toView(order, byId)));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No pudimos cargar tus compras. Intentá nuevamente.');
        this.loading.set(false);
      },
    });
  }

  statusLabel(status: string): string {
    return (
      {
        pending: 'Pendiente',
        approved: 'Confirmada',
        rejected: 'Rechazada',
        shipped: 'Enviada',
      }[status] ?? status
    );
  }

  private toView(order: Order, products: Map<string, Product>): PurchaseView {
    return {
      ...order,
      itemDetails: order.items.map((item) => {
        const product = products.get(item.productId);
        return {
          name: product?.title ?? 'Producto BotanIA',
          image: product ? this.image(product) : '/products/kit-botania.jpg',
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        };
      }),
    };
  }
}