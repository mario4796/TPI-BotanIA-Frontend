import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActiveOutbreak } from '../../models/outbreak.model';

@Component({
  selector: 'app-outbreak-alert-banner',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './outbreak-alert-banner.html',
  styleUrl: './outbreak-alert-banner.css',
})
export class OutbreakAlertBanner {
  readonly outbreaks = input.required<ActiveOutbreak[]>();
  readonly compact = input(false);
  readonly expandedIds = signal<Set<string>>(new Set());

  isExpanded(outbreakId: string, index: number): boolean {
    if (this.outbreaks().length === 1 && !this.compact()) {
      return true;
    }

    if (this.expandedIds().has(outbreakId)) {
      return true;
    }

    return index === 0 && this.expandedIds().size === 0 && !this.compact();
  }

  toggleTips(outbreakId: string): void {
    this.expandedIds.update((current) => {
      const next = new Set(current);
      if (next.has(outbreakId)) {
        next.delete(outbreakId);
      } else {
        next.add(outbreakId);
      }
      return next;
    });
  }

  kindLabel(kind: string): string {
    switch (kind) {
      case 'fungal':
        return 'Hongo';
      case 'pest':
        return 'Plaga';
      default:
        return 'Alerta fitosanitaria';
    }
  }
}
