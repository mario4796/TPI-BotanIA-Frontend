import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CartService } from '../services/cart.service';

@Component({
  imports: [RouterLink],
  selector: 'app-store-checkout-result',
  template: `
    <section class="checkout-result" [class.success]="status === 'success'">
      <span class="material-symbols-outlined result-icon" aria-hidden="true">{{ status === 'success' ? 'check_circle' : 'info' }}</span>
      <p class="eyebrow">MERCADO PAGO</p>
      <h1>{{ title }}</h1>
      <p>{{ message }}</p>
      <a routerLink="/tienda" class="primary-button">Volver a la tienda</a>
    </section>
  `,
  styles: [`
    :host { display:block; }
    .checkout-result { display:grid; place-items:center; gap:12px; max-width:620px; margin:70px auto; padding:44px 24px; border:1px solid var(--line); border-radius:18px; background:var(--surface); text-align:center; }
    .result-icon { color:var(--accent-text); font-size:62px; }
    .checkout-result h1, .checkout-result p { margin:0; }
    .checkout-result > p:not(.eyebrow) { color:var(--muted); }
    .checkout-result a { margin-top:12px; text-decoration:none; }
  `],
})
export class StoreCheckoutResult implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly cart = inject(CartService);
  status = 'pending';
  title = 'Pago en proceso';
  message = 'Mercado Pago todavía está confirmando tu operación.';

  ngOnInit(): void {
    this.status = this.route.snapshot.paramMap.get('status') ?? 'pending';
    if (this.status === 'success') {
      this.cart.clear();
      this.title = '¡Compra confirmada!';
      this.message = 'Tu carrito fue vaciado y recibimos correctamente tu pedido.';
    } else if (this.status === 'failure') {
      this.title = 'El pago no se completó';
      this.message = 'Podés revisar tu carrito e intentar nuevamente cuando quieras.';
    }
  }
}
