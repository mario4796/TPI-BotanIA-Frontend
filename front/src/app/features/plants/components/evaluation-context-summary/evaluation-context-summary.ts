import { Component, computed, input } from '@angular/core';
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
        `${used.previousAssessmentsCount} ${used.previousAssessmentsCount === 1 ? 'evaluación previa' : 'evaluaciones previas'}`,
      );
    }
    const feedbackTotal = used.feedbacksCount + used.observationsCount;
    if (feedbackTotal > 0) {
      tags.push(
        `${feedbackTotal} ${feedbackTotal === 1 ? 'valoración u observación' : 'valoraciones y observaciones'}`,
      );
    }
    if (used.includedSensor) {
      tags.push('sensor activo');
    }
    if (used.includedWeather) {
      tags.push('clima del domicilio');
    }

    return tags;
  });

  readonly hasContent = computed(
    () =>
      Boolean(this.contextUsed()) ||
      Boolean(this.contextualSummary()?.trim()) ||
      this.contextualRecommendations().length > 0,
  );
}
