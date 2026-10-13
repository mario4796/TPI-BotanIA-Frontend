import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-analysis-loading-modal',
  template: `
    <div class="analysis-loading-overlay" role="dialog" aria-modal="true" aria-labelledby="analysis-loading-title">
      <div class="analysis-loading-card">
        <div class="analysis-loading-status" role="status" aria-live="polite">
          <span class="analysis-loading-spinner" aria-hidden="true"></span>
          <h2 id="analysis-loading-title">{{ title }}</h2>
          <p>{{ description }}</p>
          <span class="analysis-loading-elapsed">{{ elapsedSeconds }} s</span>
          <small>Este proceso puede tardar unos segundos.</small>
        </div>
        @if (cancelable) {
          <button type="button" class="analysis-cancel-button" (click)="cancelled.emit()">
            Cancelar análisis
          </button>
        }
      </div>
    </div>
  `,
  styles: `
    .analysis-loading-overlay {
      position: fixed;
      z-index: 1000;
      inset: 0;
      display: grid;
      place-items: center;
      padding: 24px;
      background: rgb(4 10 7 / 78%);
      backdrop-filter: blur(5px);
    }

    .analysis-loading-card {
      width: min(100%, 380px);
      padding: 34px 28px;
      border: 1px solid var(--line);
      border-radius: 20px;
      background: var(--surface);
      box-shadow: 0 24px 80px rgb(0 0 0 / 35%);
      text-align: center;
    }

    .analysis-loading-status {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    .analysis-loading-spinner {
      width: 48px;
      height: 48px;
      border: 4px solid color-mix(in srgb, var(--lime) 22%, transparent);
      border-top-color: var(--lime);
      border-radius: 50%;
      animation: analysis-spin 0.9s linear infinite;
    }

    .analysis-loading-card h2 {
      margin: 8px 0 0;
      color: var(--text);
      font-size: 20px;
      font-weight: 600;
    }

    .analysis-loading-card p,
    .analysis-loading-card small {
      margin: 0;
      color: var(--muted);
      line-height: 1.5;
    }

    .analysis-loading-elapsed {
      color: var(--accent-text);
      font-size: 24px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .analysis-cancel-button {
      min-height: 40px;
      margin-top: 20px;
      padding: 9px 18px;
      border: 1px solid var(--line-strong);
      border-radius: 9px;
      background: transparent;
      color: var(--text-soft);
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }

    .analysis-cancel-button:hover,
    .analysis-cancel-button:focus-visible {
      border-color: var(--accent-text);
      color: var(--accent-text);
    }

    @keyframes analysis-spin {
      to {
        transform: rotate(360deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .analysis-loading-spinner {
        animation-duration: 2.5s;
      }
    }
  `,
})
export class AnalysisLoadingModal {
  @Input() title = 'Analizando tu planta';
  @Input() description = 'Gemma está revisando la imagen y preparando una ficha inicial.';
  @Input() elapsedSeconds = 0;
  @Input() cancelable = false;
  @Output() readonly cancelled = new EventEmitter<void>();
}
