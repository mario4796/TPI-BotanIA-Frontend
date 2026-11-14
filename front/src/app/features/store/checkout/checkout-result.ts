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
  template: `
    <section class="checkout-result" [class.success]="status === 'success'">
      <span class="material-symbols-outlined result-icon" aria-hidden="true">{{ status === 'success' ? 'check_circle' : 'info' }}</span>
      <p class="eyebrow">MERCADO PAGO</p>
      <h1>{{ title }}</h1>
      <p>{{ message }}</p>

      @if (loading()) {
        <p class="muted">Cargando el detalle de tu pedido...</p>
      } @else if (order(); as currentOrder) {
        <article class="order-summary">
          <div class="order-heading">
            <div>
              <p class="eyebrow">PEDIDO</p>
              <strong>#{{ currentOrder.id.slice(0, 8) }}</strong>
            </div>
            <span class="status">{{ statusLabel(currentOrder.status) }}</span>
          </div>

          <div class="order-items">
            @for (item of currentOrder.items; track item.id) {
              <div class="order-item">
                <img [src]="itemImage(item.productId)" [alt]="itemName(item.productId)" />
                <div>
                  <strong>{{ itemName(item.productId) }}</strong>
                  <span>{{ item.quantity }} × {{ item.unitPrice | currency:'ARS':'symbol':'1.2-2' }}</span>
                </div>
                <strong>{{ item.quantity * item.unitPrice | currency:'ARS':'symbol':'1.2-2' }}</strong>
              </div>
            }
          </div>

          <div class="order-total">
            <div>
              <span>Total</span>
              @if (currentOrder.shippingAmount > 0) {
                <small class="shipping-detail">
                  Incluye {{ currentOrder.shippingAmount | currency:'ARS':'symbol':'1.0-0' }} de envío
                </small>
              }
            </div>
            <strong>{{ currentOrder.totalAmount | currency:'ARS':'symbol':'1.2-2' }}</strong>
          </div>
          <small>Realizado el {{ currentOrder.createdAt | date:'dd/MM/yyyy, HH:mm' }}</small>
        </article>
      } @else if (status === 'success') {
        <p class="muted">El pago fue recibido. El detalle del pedido estará disponible en “Mis compras” cuando se confirme la operación.</p>
      }

      <div class="actions">
        <a routerLink="/compras" class="secondary-button">Ver mis compras</a>
        <a routerLink="/tienda" class="primary-button">Volver a la tienda</a>
      </div>
    </section>
  `,
  styles: [`
    :host { display:block; }
    .checkout-result { display:grid; place-items:center; gap:12px; max-width:680px; margin:50px auto; padding:44px 24px; border:1px solid var(--line); border-radius:18px; background:var(--surface); text-align:center; }
    .result-icon { color:var(--accent-text); font-size:62px; }
    .checkout-result h1, .checkout-result p { margin:0; }
    .checkout-result > p:not(.eyebrow) { color:var(--muted); }
    .muted, small { color:var(--muted); }
    .order-summary { width:100%; margin-top:12px; padding:20px; border:1px solid var(--line); border-radius:14px; text-align:left; }
    .order-heading, .order-total { display:flex; align-items:center; justify-content:space-between; gap:16px; }
    .order-heading strong { font-size:1.15rem; }
    .status { padding:5px 10px; border-radius:999px; background:color-mix(in srgb, var(--accent) 15%, transparent); color:var(--accent-text); font-size:.85rem; }
    .order-items { display:grid; gap:12px; margin:18px 0; }
    .order-item { display:grid; grid-template-columns:48px 1fr auto; align-items:center; gap:12px; }
    .order-item img { width:48px; height:48px; border-radius:8px; object-fit:cover; }
    .order-item div { display:grid; gap:3px; }
    .order-item span { color:var(--muted); font-size:.9rem; }
    .order-total { padding-top:14px; border-top:1px solid var(--line); font-size:1.05rem; }
    .shipping-detail { display:block; margin-top:4px; color:var(--muted); font-size:.8rem; font-weight:400; }
    .order-summary small { display:block; margin-top:12px; }
    .actions { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:12px; }
    .actions a { text-decoration:none; }
  `],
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
