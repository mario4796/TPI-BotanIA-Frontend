import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { apiErrorMessage } from '../../core/http/api-error';
import { Order } from './models/order.model';
import { Product, productImage } from '../store/models/product.model';
import { OrderApiService } from './services/order-api.service';
import { ProductApiService } from '../store/services/product-api.service';

interface PurchaseCardView {
  cardKey: string;
  orderId: string;
  createdAt?: string;
  status: string;
  discountPercent: number;
  discountAmount: number;
  shippingAmount: number;
  shippingDistanceKm: number | null;
  orderItemsCount: number;
  item: {
    name: string;
    image: string;
    quantity: number;
    originalUnitPrice: number;
    unitPrice: number;
    subtotal: number;
  };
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

  readonly cards = signal<PurchaseCardView[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly image = productImage;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      orders: this.ordersApi.getMyOrders(),
      products: this.productsApi.getAll(),
    }).subscribe({
      next: ({ orders, products }) => {
        const byId = new Map(products.map((product) => [product.id, product]));
        const flattenedCards = orders.flatMap((order) => this.toCards(order, byId));
        this.cards.set(flattenedCards);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(
          apiErrorMessage(error, 'No pudimos cargar tus compras. Intentá nuevamente.'),
        );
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

  private toCards(order: Order, products: Map<string, Product>): PurchaseCardView[] {
    const items = order.items ?? [];
    return items.map((item, index) => {
      const product = products.get(item.productId);
      const subtotal = item.unitPrice * item.quantity;

      return {
        cardKey: `${order.id}-${item.id ?? item.productId}-${index}`,
        orderId: order.id,
        createdAt: order.createdAt,
        status: order.status,
        discountPercent: order.discountPercent ?? 0,
        discountAmount: order.discountAmount ?? 0,
        shippingAmount: order.shippingAmount,
        shippingDistanceKm: order.shippingDistanceKm,
        orderItemsCount: items.length,
        item: {
          name: product?.title ?? 'Producto BotanIA',
          image: product ? this.image(product) : '/products/kit-botania.jpg',
          quantity: item.quantity,
          originalUnitPrice:
            item.originalUnitPrice && item.originalUnitPrice > 0
              ? item.originalUnitPrice
              : item.unitPrice,
          unitPrice: item.unitPrice,
          subtotal,
        },
      };
    });
  }
}
