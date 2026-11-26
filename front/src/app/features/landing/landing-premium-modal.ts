import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-landing-premium-modal',
  template: `
    @if (open) {
      <button
        class="landing-modal-backdrop"
        type="button"
        aria-label="Cerrar ventana de Plan Premium"
        (click)="close.emit()"
      ></button>

      <section
        class="landing-premium-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="landing-premium-title"
      >
        <button class="close-btn" type="button" aria-label="Cerrar" (click)="close.emit()">
          <span class="material-symbols-outlined" aria-hidden="true">close</span>
        </button>

        <div class="brand-header">
          <img
            class="brand-logo-mark"
            src="/logos/Logo - modo claro (sin fondo).svg"
            alt="BotanIA"
          />
        </div>
        <div class="plan-pill-row">
          <span class="plan-pill">
            <span class="material-symbols-outlined" aria-hidden="true">workspace_premium</span>
            PLAN PREMIUM
          </span>
        </div>

        <div class="hero-header">
          <h2 id="landing-premium-title">Estás a un paso de mejorar tu experiencia</h2>
          <p>
            Desbloqueá todas las herramientas de BotanIA y llevá el cuidado de tus plantas al
            siguiente nivel.
          </p>
        </div>

        <div class="plan-summary">
          <div class="plan-price-row">
            <div>
              <h3>Plan Premium</h3>
              <small>Suscripción mensual · Activación inmediata</small>
            </div>
            <div class="price-box">
              <strong>$8.000</strong>
              <span>por mes</span>
            </div>
          </div>

          <ul class="benefits-list">
            <li>
              <span class="material-symbols-outlined check-icon" aria-hidden="true"
                >check_circle</span
              >
              <span>Identificaciones y diagnósticos ilimitados</span>
            </li>
            <li>
              <span class="material-symbols-outlined check-icon" aria-hidden="true"
                >check_circle</span
              >
              <span>Múltiples domicilios y microclimas</span>
            </li>
            <li>
              <span class="material-symbols-outlined check-icon" aria-hidden="true"
                >check_circle</span
              >
              <span>Alertas en Telegram y anticipos climáticos</span>
            </li>
            <li>
              <span class="material-symbols-outlined check-icon" aria-hidden="true"
                >check_circle</span
              >
              <span>Compatibilidad de plantas y germinación</span>
            </li>
            <li>
              <span class="material-symbols-outlined check-icon" aria-hidden="true"
                >check_circle</span
              >
              <span>Beneficios exclusivos en la tienda</span>
            </li>
          </ul>
        </div>

        <div class="mp-box">
          <div class="mp-title">
            <img class="mp-logo-img" src="/logo/logo-mp.png" alt="Mercado Pago" />
            <strong>Pago seguro con Mercado Pago</strong>
          </div>
          <p>Serás redirigido a Mercado Pago para completar la contratación.</p>
        </div>

        <button
          class="mp-cta"
          type="button"
          [disabled]="loading"
          (click)="continueToMercadoPago.emit()"
        >
          <span class="material-symbols-outlined" aria-hidden="true">lock</span>
          <span>{{
            loading ? 'Redirigiendo a Mercado Pago...' : 'Continuar con Mercado Pago'
          }}</span>
        </button>

        <p class="legal-note">
          Podés cancelar cuando quieras, sujeto a las condiciones de la suscripción.
        </p>
      </section>
    }
  `,
  styles: `
    :host {
      display: contents;
      color-scheme: light;
      --premium-card: #e3d8f7;
      --premium-surface: rgba(255, 255, 255, 0.52);
      --premium-ink: #4b3478;
      --premium-text: #251b38;
      --premium-muted: #62516f;
      --premium-line: rgba(75, 52, 120, 0.28);
      --premium-backdrop: rgba(23, 18, 36, 0.45);
      --premium-shadow: 0 22px 60px rgba(75, 52, 120, 0.22);
      --premium-gradient: linear-gradient(135deg, #5b3e96 0%, #3f296b 100%);
      --premium-button-text: #ffffff;
      --premium-glow-a: rgba(124, 58, 237, 0.18);
      --premium-glow-b: rgba(75, 52, 120, 0.18);
    }

    @keyframes backdropFadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    @keyframes modalPopIn {
      from {
        opacity: 0;
        transform: translate(-50%, -46%) scale(0.96);
      }
      to {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
    }

    .brand-header,
    .plan-pill-row {
      display: flex;
      justify-content: center;
    }

    .plan-pill .material-symbols-outlined {
      font-size: 15px;
    }

    .plan-summary {
      margin: 20px 0 14px;
      padding: 16px;
      border: 1px solid var(--premium-line);
      border-radius: 14px;
      background: var(--premium-surface);
    }

    .check-icon {
      flex-shrink: 0;
    }

    .close-btn:focus-visible,
    .mp-cta:focus-visible {
      outline: 3px solid var(--premium-ink);
      outline-offset: 3px;
    }

    .landing-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1300;
      border: 0;
      background: var(--premium-backdrop);
      backdrop-filter: blur(4px);
      cursor: pointer;
      animation: backdropFadeIn 180ms ease-out forwards;
    }

    .landing-premium-modal {
      position: fixed;
      top: 50%;
      left: 50%;
      z-index: 1301;
      transform: translate(-50%, -50%);
      width: min(560px, calc(100vw - 32px));
      max-height: calc(100dvh - 32px);
      box-sizing: border-box;
      overflow-y: auto;
      padding: 24px 28px 22px;
      border: 1px solid var(--premium-line);
      border-radius: 20px;
      background:
        radial-gradient(circle at 20% 20%, var(--premium-glow-a), transparent 55%),
        radial-gradient(circle at 82% 80%, var(--premium-glow-b), transparent 58%),
        var(--premium-card);
      color: var(--premium-text);
      box-shadow: var(--premium-shadow);
      animation: modalPopIn 220ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @media (prefers-reduced-motion: reduce) {
      .landing-modal-backdrop,
      .landing-premium-modal {
        animation: none;
      }
    }

    .close-btn {
      position: absolute;
      top: 18px;
      right: 18px;
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--premium-muted);
      cursor: pointer;
    }

    .close-btn:hover {
      background: var(--premium-surface);
      color: var(--premium-text);
    }

    .plan-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 999px;
      background: var(--premium-gradient);
      color: var(--premium-button-text);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
    }

    .hero-header {
      margin-top: 8px;
      text-align: center;
    }

    .brand-logo-mark {
      display: block;
      height: 36px;
      width: auto;
      max-width: 180px;
      margin: 0 auto 8px;
      object-fit: contain;
    }

    .hero-header h2 {
      margin: 6px 0 6px;
      font-size: 24px;
      font-weight: 700;
      line-height: 1.25;
      color: var(--premium-text);
    }

    .hero-header p {
      margin: 0;
      color: var(--premium-muted);
      font-size: 14px;
    }

    .plan-price-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 14px;
    }

    .plan-price-row h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: var(--premium-text);
    }

    .plan-price-row small {
      color: var(--premium-muted);
      font-size: 12.5px;
    }

    .price-box {
      text-align: right;
    }

    .price-box strong {
      display: block;
      font-size: 26px;
      font-weight: 800;
      line-height: 1.1;
      color: var(--premium-ink);
    }

    .price-box span {
      font-size: 12px;
      color: var(--premium-muted);
    }

    .benefits-list {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .benefits-list li {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      color: var(--premium-text);
    }

    .check-icon {
      font-size: 19px;
      color: var(--premium-ink);
    }

    .mp-box {
      padding: 12px 14px;
      margin-bottom: 16px;
      border-radius: 12px;
      background: var(--premium-surface);
      border: 1px solid var(--premium-line);
    }

    .mp-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: var(--premium-text);
    }

    .mp-logo-img {
      height: 22px;
      width: auto;
      object-fit: contain;
      flex-shrink: 0;
    }

    .mp-box p {
      margin: 4px 0 0 30px;
      font-size: 13px;
      color: var(--premium-muted);
    }

    .mp-cta {
      width: 100%;
      min-height: 48px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px 18px;
      border: 0;
      border-radius: 12px;
      background: var(--premium-gradient);
      color: var(--premium-button-text);
      box-shadow: 0 8px 22px color-mix(in srgb, var(--premium-ink) 28%, transparent);
      font: inherit;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition:
        background 150ms ease,
        transform 150ms ease;
    }

    .mp-cta:hover:not(:disabled) {
      filter: brightness(1.08);
      transform: translateY(-1px);
    }

    .mp-cta:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .mp-cta .material-symbols-outlined {
      font-size: 18px;
    }

    .legal-note {
      margin: 12px 0 0;
      text-align: center;
      font-size: 12px;
      color: var(--premium-muted);
    }
    @media (max-width: 400px) {
      .landing-premium-modal {
        padding: 24px 16px 20px;
      }
      .plan-price-row {
        flex-wrap: wrap;
      }
      .price-box {
        text-align: left;
      }
    }
  `,
})
export class LandingPremiumModal {
  @Input() open = false;
  @Input() loading = false;
  @Output() close = new EventEmitter<void>();
  @Output() continueToMercadoPago = new EventEmitter<void>();
}
