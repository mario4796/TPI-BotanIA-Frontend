import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PlanEntitlementsStore } from '../../../../app/core/plans/plan-entitlements.store';
import { PremiumActionService } from '../../../../app/layouts/actions-premium-modal/actions-premium-modal';

@Component({
  selector: 'app-subscription-result',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './subscription-result.html',
  styleUrl: './subscription-result.css',
})
export class SubscriptionResult implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly planEntitlements = inject(PlanEntitlementsStore, { optional: true });
  private readonly premiumAction = inject(PremiumActionService);

  status: 'success' | 'pending' | 'failure' = 'pending';
  title = 'Suscripción en proceso';
  message = 'Mercado Pago todavía está confirmando tu suscripción a BotanIA Premium.';

  readonly loading = signal(false);
  readonly isPremiumActive = computed(() => this.planEntitlements?.isPremium() ?? false);

  ngOnInit(): void {
    const rawStatus =
      this.route.snapshot.paramMap.get('status') ??
      this.route.snapshot.queryParamMap.get('status') ??
      'pending';

    if (rawStatus === 'approved' || rawStatus === 'success') {
      this.status = 'success';
      this.title = '¡Bienvenido a BotanIA Premium!';
      this.message =
        'Tu suscripción fue confirmada. Ya tenés todos los beneficios desbloqueados en tu cuenta.';
      this.refreshEntitlements();
    } else if (rawStatus === 'rejected' || rawStatus === 'failure') {
      this.status = 'failure';
      this.title = 'No se pudo completar la suscripción';
      this.message =
        'El pago no fue aprobado o se canceló. No se realizó ningún cargo y podés volver a intentarlo cuando quieras.';
    } else {
      this.status = 'pending';
      this.refreshEntitlements();
    }
  }

  retrySubscription(): void {
    this.premiumAction.open({ action: 'general' });
  }

  private refreshEntitlements(): void {
    if (!this.planEntitlements) return;
    this.loading.set(true);
    this.planEntitlements.refresh();
    setTimeout(() => this.loading.set(false), 800);
  }
}