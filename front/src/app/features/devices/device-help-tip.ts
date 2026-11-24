import { Component, input } from '@angular/core';
import { TooltipModule } from '@openng/optimus-ui/tooltip';

@Component({
  selector: 'app-device-help-tip',
  imports: [TooltipModule],
  template: `
    <button
      #trigger
      type="button"
      [attr.aria-label]="label() + '. ' + text()"
      [pTooltip]="text()"
      tooltipEvent="both"
      tooltipPosition="top"
      (click)="trigger.focus()"
    >
      <span class="material-symbols-outlined" aria-hidden="true">help</span>
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      vertical-align: middle;
    }
    button {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: var(--cyan);
      cursor: help;
    }
    button:hover,
    button:focus-visible {
      background: var(--surface-soft);
    }
    button:focus-visible {
      outline: 2px solid var(--focus-ring);
    }
    span {
      font-size: 19px;
    }
  `,
})
export class DeviceHelpTip {
  readonly label = input.required<string>();
  readonly text = input.required<string>();
}
