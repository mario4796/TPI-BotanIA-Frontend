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
        <div class="modal-fx-clip" aria-hidden="true">
          <div class="modal-ambient-glow"></div>
          <div class="modal-shimmer-sweep"></div>
        </div>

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
            <span class="material-symbols-outlined badge-lock-icon" aria-hidden="true">workspace_premium</span>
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
            <span class="pill-unlimited">
              <span class="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              {{ cfg.premiumValue ?? currentCopy().premiumValue }}
            </span>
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
          <span class="cta-sheen" aria-hidden="true"></span>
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
      --modal-card-bg: #231b38;
      --modal-backdrop-bg: rgba(6, 4, 13, 0.72);
      --modal-shadow: 0 24px 70px rgba(0, 0, 0, 0.52);
      --modal-cta-bg: linear-gradient(135deg, #dfd2f9 0%, #bfa6f0 100%);
      --modal-cta-text: #1b142b;
      --premium-surface: #2d2347;
      --premium-ink: #cbb8f2;
      --premium-glow-a: rgba(167, 139, 250, 0.24);
      --premium-glow-b: rgba(109, 40, 217, 0.26);
      --premium-pill-bg: linear-gradient(135deg, #dfd2f9 0%, #bfa6f0 100%);
      --premium-pill-ink: #1b142b;
      --shimmer-color: rgba(255, 255, 255, 0.08);
    }

    :host-context([data-theme='light']) {
      --modal-card-bg: #e3d8f7;
      --modal-backdrop-bg: rgba(23, 18, 36, 0.45);
      --modal-shadow: 0 22px 60px rgba(75, 52, 120, 0.22);
      --modal-cta-bg: linear-gradient(135deg, #5b3e96 0%, #3f296b 100%);
      --modal-cta-text: #ffffff;
      --premium-surface: rgba(255, 255, 255, 0.52);
      --premium-ink: #4b3478;
      --premium-glow-a: rgba(124, 58, 237, 0.18);
      --premium-glow-b: rgba(75, 52, 120, 0.18);
      --premium-pill-bg: linear-gradient(135deg, #5b3e96 0%, #3f296b 100%);
      --premium-pill-ink: #ffffff;
      --shimmer-color: rgba(255, 255, 255, 0.26);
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
        transform: translate(-50%, -48%) scale(0.97);
      }
      to {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
    }

    @keyframes modalGlowPulse {
      0%, 100% {
        opacity: 0.65;
      }
      50% {
        opacity: 1;
      }
    }

    @keyframes modalSweep {
      0%, 62% {
        left: -50%;
        opacity: 0;
      }
      72% {
        opacity: 1;
      }
      92%, 100% {
        left: 110%;
        opacity: 0;
      }
    }

    .action-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1300;
      border: 0;
      background: var(--modal-backdrop-bg);
      backdrop-filter: blur(5px);
      cursor: pointer;
      animation: actionBackdropFadeIn 180ms ease-out forwards;
    }

    .premium-action-modal {
      position: fixed;
      top: 50%;
      left: 50%;
      z-index: 1301;
      transform: translate(-50%, -50%);
      box-sizing: border-box;
      width: min(500px, calc(100vw - 32px));
      max-height: calc(100vh - 32px);
      overflow-y: auto;
      overflow-x: clip;
      padding: 26px 26px 22px;
      border: 1px solid color-mix(in srgb, var(--premium-ink) 42%, transparent);
      border-radius: 20px;
      background: var(--modal-card-bg);
      color: var(--text);
      text-align: center;
      box-shadow: var(--modal-shadow);
      animation: actionModalPopIn 220ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    .modal-fx-clip {
      position: absolute;
      inset: 0;
      border-radius: inherit;
      overflow: hidden;
      pointer-events: none;
      z-index: 0;
    }

    .modal-ambient-glow {
      position: absolute;
      inset: 0;
      background:
        radial-gradient(circle at 20% 20%, var(--premium-glow-a) 0%, transparent 55%),
        radial-gradient(circle at 82% 80%, var(--premium-glow-b) 0%, transparent 58%);
      animation: modalGlowPulse 6.5s ease-in-out infinite;
    }

    .modal-shimmer-sweep {
      position: absolute;
      top: 0;
      bottom: 0;
      left: -50%;
      width: 45%;
      transform: skewX(-20deg);
      background: linear-gradient(
        90deg,
        transparent 0%,
        var(--shimmer-color) 50%,
        transparent 100%
      );
      animation: modalSweep 7s ease-in-out infinite;
    }

    .premium-action-modal > :not(.modal-fx-clip) {
      position: relative;
      z-index: 1;
    }

    .premium-action-modal > .close-btn {
      position: absolute;
      z-index: 2;
    }

    @media (prefers-reduced-motion: reduce) {
      .action-modal-backdrop,
      .premium-action-modal,
      .modal-ambient-glow,
      .modal-shimmer-sweep,
      .cta-sheen {
        animation: none !important;
      }
    }

    .close-btn {
      top: 15px;
      right: 15px;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border: 1px solid transparent;
      border-radius: 11px;
      background: transparent;
      color: var(--muted);
      cursor: pointer;
      transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
    }

    .close-btn:hover:not(:disabled) {
      background: var(--premium-surface);
      border-color: color-mix(in srgb, var(--premium-ink) 26%, transparent);
      color: var(--premium-ink);
    }

    .brand-header {
      display: flex;
      justify-content: center;
      margin-bottom: 10px;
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
      padding: 6px 14px;
      border-radius: 999px;
      background: var(--premium-pill-bg);
      color: var(--premium-pill-ink);
      font-size: 11.5px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      line-height: 1;
      box-shadow: 0 4px 14px color-mix(in srgb, var(--premium-ink) 25%, transparent);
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
      letter-spacing: -0.015em;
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
      border: 1px solid color-mix(in srgb, var(--premium-ink) 28%, var(--line, rgba(255, 255, 255, 0.1)));
      border-radius: 14px;
      background: var(--premium-surface);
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
      background: color-mix(in srgb, var(--premium-ink) 24%, var(--line, rgba(255, 255, 255, 0.1)));
    }

    .summary-row.highlight {
      padding-top: 8px;
      color: var(--text);
      font-weight: 700;
    }

    .pill-unlimited {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 12px;
      border: 1px solid color-mix(in srgb, var(--premium-ink) 38%, transparent);
      border-radius: 999px;
      background: color-mix(in srgb, var(--premium-ink) 16%, transparent);
      color: var(--premium-ink);
      font-size: 12.5px;
      font-weight: 800;
    }

    .pill-unlimited .material-symbols-outlined {
      font-size: 14px;
    }

    .mp-badge-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 12px;
      margin-bottom: 16px;
      border: 1px solid color-mix(in srgb, var(--premium-ink) 24%, var(--line, rgba(255, 255, 255, 0.1)));
      border-radius: 12px;
      background: var(--premium-surface);
      color: var(--text-soft);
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
      position: relative;
      overflow: hidden;
      width: 100%;
      min-height: 48px;
      padding: 12px 18px;
      border: 0;
      border-radius: 12px;
      background: var(--modal-cta-bg);
      color: var(--modal-cta-text);
      font: inherit;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 8px 22px color-mix(in srgb, var(--premium-ink) 28%, transparent);
      transition: filter 160ms ease, transform 160ms ease, box-shadow 160ms ease;
    }

    .cta-sheen {
      position: absolute;
      top: 0;
      bottom: 0;
      left: -55%;
      width: 45%;
      pointer-events: none;
      transform: skewX(-20deg);
      background: linear-gradient(
        90deg,
        transparent,
        rgba(255, 255, 255, 0.28),
        transparent
      );
      transition: left 550ms ease;
    }

    .primary-cta:hover:not(:disabled) {
      filter: brightness(1.06);
      transform: translateY(-1px);
      box-shadow: 0 12px 26px color-mix(in srgb, var(--premium-ink) 38%, transparent);
    }

    .primary-cta:hover:not(:disabled) .cta-sheen {
      left: 120%;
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
      transition: color 150ms ease;
    }

    .secondary-dismiss:hover:not(:disabled) {
      color: var(--premium-ink);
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