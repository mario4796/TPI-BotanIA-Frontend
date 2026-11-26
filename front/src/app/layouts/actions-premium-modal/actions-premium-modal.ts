import { Component, computed, inject, Injectable, signal } from '@angular/core';
import { SubscriptionService } from '../../core/services/subscription/subscription.service';

export type PremiumActionType =
  | 'diagnostics'
  | 'locations'
  | 'telegram'
  | 'compatibility'
  | 'general';

export interface PremiumActionConfig {
  action: PremiumActionType;
  title?: string;
  description?: string;
  currentLabel?: string;
  currentValue?: string;
  premiumValue?: string;
  ctaLabel?: string;
  onUpgrade?: () => void;
}

const ACTION_COPY: Record<
  PremiumActionType,
  {
    description: string;
    currentLabel: string;
    currentValue: string;
    premiumValue: string;
  }
> = {
  diagnostics: {
    description:
      'Alcanzaste el límite de diagnósticos disponibles en tu plan gratuito. Pasate a Premium y analizá tus plantas sin límites.',
    currentLabel: 'Diagnósticos utilizados',
    currentValue: '4 de 4',
    premiumValue: 'Ilimitados',
  },
  locations: {
    description: 'Gestioná múltiples domicilios y microclimas con Premium.',
    currentLabel: 'Domicilios activos',
    currentValue: '1 de 1',
    premiumValue: 'Ilimitados',
  },
  telegram: {
    description: 'Recibí alertas y anticipos climáticos con el plan Premium.',
    currentLabel: 'Alertas en Telegram',
    currentValue: 'Solo web',
    premiumValue: 'Telegram + Web',
  },
  compatibility: {
    description: 'Descubrí qué plantas pueden convivir con el plan Premium.',
    currentLabel: 'Compatibilidad de plantas',
    currentValue: 'No incluido',
    premiumValue: 'Habilitado',
  },
  general: {
    description:
      'Esta función forma parte del plan Premium de BotanIA. Pasate para desbloquearla.',
    currentLabel: 'Plan actual',
    currentValue: 'Gratuito',
    premiumValue: 'Premium',
  },
};

@Injectable({ providedIn: 'root' })
export class PremiumActionService {
  private readonly _config = signal<PremiumActionConfig | null>(null);
  readonly config = this._config.asReadonly();
  readonly isOpen = computed(() => this._config() !== null);

  open(config: PremiumActionConfig): void {
    this._config.set(config);
  }

  close(): void {
    this._config.set(null);
  }
}

@Component({
  selector: 'app-action-premium-modal',
  template: `
    @if (actionModal.config(); as cfg) {
      <button
        class="action-modal-backdrop"
        type="button"
        aria-label="Cerrar aviso de función Premium"
        [disabled]="subscriptionService.isRedirecting()"
        (click)="actionModal.close()"
      ></button>

      <section
        class="premium-action-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-action-title"
      >
        <button
          class="close-btn"
          type="button"
          aria-label="Cerrar"
          [disabled]="subscriptionService.isRedirecting()"
          (click)="actionModal.close()"
        >
          <span class="material-symbols-outlined" aria-hidden="true">close</span>
        </button>

        <div class="brand-header">
          <img
            class="brand-logo brand-logo--dark"
            src="/logos/favicon.svg"
            alt="BotanIA"
          />
          <img
            class="brand-logo brand-logo--light"
            src="/logos/Logo - modo claro (sin fondo).svg"
            alt="BotanIA"
          />
        </div>

        <div class="feature-badge-row">
          <span class="feature-badge">
            <span class="material-symbols-outlined badge-lock-icon" aria-hidden="true">lock</span>
            <span>Función Premium</span>
          </span>
        </div>

        <h2 id="premium-action-title">
          {{ cfg.title ?? '¡Esta función te espera en Premium!' }}
        </h2>

        <p class="action-description">
          {{ cfg.description ?? currentCopy().description }}
        </p>

        <div class="plan-summary">
          <div class="summary-row">
            <span>Tu plan actual</span>
            <strong>Gratuito</strong>
          </div>
          <div class="summary-row">
            <span>{{ cfg.currentLabel ?? currentCopy().currentLabel }}</span>
            <strong>{{ cfg.currentValue ?? currentCopy().currentValue }}</strong>
          </div>
          <div class="summary-divider"></div>
          <div class="summary-row highlight">
            <span>Con Premium</span>
            <span class="pill-unlimited">{{ cfg.premiumValue ?? currentCopy().premiumValue }}</span>
          </div>
        </div>

        <div class="mp-badge-row">
          <img class="mp-logo-img" src="/logo/logo-mp.png" alt="Mercado Pago" />
          <span>Suscripción mensual $8.000 · Pago seguro con Mercado Pago</span>
        </div>

        @if (subscriptionService.error(); as errorMsg) {
          <p class="error-banner" role="alert">{{ errorMsg }}</p>
        }

        <button
          class="primary-cta"
          type="button"
          [disabled]="subscriptionService.isRedirecting()"
          (click)="onUpgrade()"
        >
          @if (subscriptionService.isRedirecting()) {
            Redirigiendo a Mercado Pago...
          } @else {
            {{ cfg.ctaLabel ?? 'Descubrir Premium · $8.000/mes' }}
          }
        </button>

        <button
          class="secondary-dismiss"
          type="button"
          [disabled]="subscriptionService.isRedirecting()"
          (click)="actionModal.close()"
        >
          También podés continuar usando BotanIA con tu plan gratuito.
        </button>
      </section>
    }
  `,
  styles: `
    :host {
      display: contents;
      --modal-card-bg: var(--surface, #101c17);
      --modal-backdrop-bg: rgba(4, 12, 7, 0.72);
      --modal-shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
      --modal-cta-bg: var(--accent-text, #c3ec88);
      --modal-cta-text: var(--accent-contrast, #192617);
    }

    :host-context([data-theme='light']) {
      --modal-card-bg: #ffffff;
      --modal-backdrop-bg: rgba(23, 35, 27, 0.45);
      --modal-shadow: 0 24px 70px rgba(23, 35, 27, 0.18);
      --modal-cta-bg: #2e7d32;
      --modal-cta-text: #ffffff;
    }

    .brand-logo--light {
      display: none;
    }

    :host-context([data-theme='light']) .brand-logo--dark {
      display: none;
    }

    :host-context([data-theme='light']) .brand-logo--light {
      display: block;
    }

    @keyframes actionBackdropFadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    @keyframes actionModalPopIn {
      from {
        opacity: 0;
        transform: translate(-50%, -46%) scale(0.96);
      }
      to {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
    }

    .action-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1300;
      border: 0;
      background: var(--modal-backdrop-bg);
      backdrop-filter: blur(4px);
      cursor: pointer;
      animation: actionBackdropFadeIn 180ms ease-out forwards;
    }

    .premium-action-modal {
      position: fixed;
      top: 50%;
      left: 50%;
      z-index: 1301;
      transform: translate(-50%, -50%);
      width: min(500px, calc(100vw - 32px));
      max-height: calc(100vh - 32px);
      overflow-y: auto;
      padding: 26px 26px 22px;
      border: 1px solid var(--line-strong);
      border-radius: 20px;
      background: var(--modal-card-bg);
      color: var(--text);
      text-align: center;
      box-shadow: var(--modal-shadow);
      animation: actionModalPopIn 220ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @media (prefers-reduced-motion: reduce) {
      .action-modal-backdrop,
      .premium-action-modal {
        animation: none;
      }
    }

    .close-btn {
      position: absolute;
      top: 16px;
      right: 16px;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--muted);
      cursor: pointer;
    }

    .close-btn:hover:not(:disabled) {
      background: var(--surface-soft);
      color: var(--text);
    }

    .brand-header {
      display: flex;
      justify-content: center;
      margin-bottom: 8px;
    }

    .brand-logo {
      height: 32px;
      width: auto;
      max-width: 170px;
      object-fit: contain;
    }

   .feature-badge-row {
      display: flex;
      justify-content: center;
      margin: 4px 0 12px;
    }

    .feature-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 5px 14px;
      border: 1px solid color-mix(in srgb, var(--accent-text) 45%, transparent);
      border-radius: 999px;
      background: var(--accent-surface);
      color: var(--accent-text);
      font-size: 12.5px;
      font-weight: 700;
      line-height: 1;
    }

    .badge-lock-icon {
      font-size: 15px;
      line-height: 1;
    }

    h2 {
      margin: 0 0 10px;
      font-size: 24px;
      font-weight: 700;
      line-height: 1.25;
      color: var(--text);
    }

    .action-description {
      margin: 0 0 20px;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.55;
    }

    .plan-summary {
      padding: 14px 16px;
      margin-bottom: 14px;
      border: 1px solid var(--line);
      border-radius: 14px;
      background: var(--surface-soft);
      text-align: left;
    }

    .summary-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 6px 0;
      font-size: 14px;
      color: var(--text-soft);
    }

    .summary-row strong {
      color: var(--text);
      font-weight: 700;
    }

    .summary-divider {
      height: 1px;
      margin: 8px 0;
      background: var(--line);
    }

    .summary-row.highlight {
      padding-top: 8px;
      color: var(--text);
      font-weight: 600;
    }

    .pill-unlimited {
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--accent-surface);
      color: var(--accent-text);
      font-size: 12px;
      font-weight: 700;
    }

    .mp-badge-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 12px;
      margin-bottom: 16px;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--surface-soft);
      color: var(--muted);
      font-size: 12.5px;
    }

    .mp-logo-img {
      height: 20px;
      width: auto;
      object-fit: contain;
      flex-shrink: 0;
    }

    .error-banner {
      margin: 0 0 12px;
      padding: 10px 12px;
      border: 1px solid color-mix(in srgb, #ef4444 45%, transparent);
      border-radius: 10px;
      background: color-mix(in srgb, #ef4444 12%, transparent);
      color: #fca5a5;
      font-size: 13px;
    }

    :host-context([data-theme='light']) .error-banner {
      color: #b91c1c;
    }

    .primary-cta {
      width: 100%;
      min-height: 46px;
      padding: 12px 18px;
      border: 0;
      border-radius: 12px;
      background: var(--modal-cta-bg);
      color: var(--modal-cta-text);
      font: inherit;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition: filter 150ms ease, transform 150ms ease;
    }

    .primary-cta:hover:not(:disabled) {
      filter: brightness(1.06);
      transform: translateY(-1px);
    }

    .primary-cta:disabled {
      opacity: 0.7;
      cursor: wait;
    }

    .secondary-dismiss {
      display: block;
      width: 100%;
      margin-top: 12px;
      padding: 6px;
      border: 0;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 12.5px;
      cursor: pointer;
    }

    .secondary-dismiss:hover:not(:disabled) {
      color: var(--text);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  `,
})
export class PremiumActionModal {
  readonly actionModal = inject(PremiumActionService);
  readonly subscriptionService = inject(SubscriptionService);

  readonly currentCopy = computed(() => {
    const action = this.actionModal.config()?.action ?? 'general';
    return ACTION_COPY[action];
  });

  async onUpgrade(): Promise<void> {
    const cfg = this.actionModal.config();
    if (!cfg) return;

    if (cfg.onUpgrade) {
      this.actionModal.close();
      cfg.onUpgrade();
      return;
    }

    await this.subscriptionService.startCheckout();
  }
}