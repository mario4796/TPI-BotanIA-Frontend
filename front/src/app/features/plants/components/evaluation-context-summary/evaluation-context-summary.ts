import { Component, computed, effect, input, signal } from '@angular/core';
import { EvaluationContextUsedDto } from '../../models/evaluation-feedback.model';

@Component({
  selector: 'app-evaluation-context-summary',
  templateUrl: './evaluation-context-summary.html',
  styleUrl: './evaluation-context-summary.css',
})
export class EvaluationContextSummary {
  readonly contextUsed = input<EvaluationContextUsedDto | null>(null);
  readonly contextualSummary = input<string | null>(null);
  readonly contextualRecommendations = input<string[]>([]);
  readonly showRecommendations = input(false);
  readonly defaultExpanded = input(false);

  readonly expanded = signal(false);

  constructor() {
    effect(() => {
      this.expanded.set(this.defaultExpanded());
    });
  }

  readonly sourceTags = computed(() => {
    const used = this.contextUsed();
    if (!used || !used.invokedAi) {
      return [];
    }

    const tags: string[] = [];
    if (used.careEventsCount > 0) {
      tags.push(`${used.careEventsCount} ${used.careEventsCount === 1 ? 'riego' : 'riegos'}`);
    }
    if (used.previousAssessmentsCount > 0) {
      tags.push(
        `${used.previousAssessmentsCount} ${used.previousAssessmentsCount === 1 ? 'revisión previa' : 'revisiones previas'}`,
      );
    }
    const feedbackTotal = used.feedbacksCount + used.observationsCount;
    if (feedbackTotal > 0) {
      tags.push(
        `${feedbackTotal} ${feedbackTotal === 1 ? 'valoración' : 'valoraciones'}`,
      );
    }
    if (used.includedSensor) {
      tags.push('sensor activo');
    }
    if (used.includedWeather) {
      tags.push('clima actual');
    }

    return tags;
  });

  readonly hasExpandableDetail = computed(
    () =>
      Boolean(this.contextualSummary()?.trim()) ||
      (this.showRecommendations() && this.contextualRecommendations().length > 0),
  );

  readonly hasContent = computed(
    () => Boolean(this.contextUsed()) || this.hasExpandableDetail(),
  );

  toggle(): void {
    if (!this.hasExpandableDetail()) {
      return;
    }
    this.expanded.update((current) => !current);
  }
}
