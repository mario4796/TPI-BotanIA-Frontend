import { Component, computed, input, output, signal } from '@angular/core';
import { EvaluationFeedbackDto } from '../../models/evaluation-feedback.model';
import { TimelineMilestoneData, TimelineStatus } from '../../models/plant.model';
import { EvaluationContextSummary } from '../evaluation-context-summary/evaluation-context-summary';
import { EvaluationFeedbackForm } from '../evaluation-feedback-form/evaluation-feedback-form';

export type {
  TimelineMilestoneData,
  TimelineObservation,
  TimelineProtocol,
  TimelineStatus,
  TimelineTelemetry,
} from '../../models/plant.model';

@Component({
  selector: 'app-timeline-milestone',
  imports: [EvaluationContextSummary, EvaluationFeedbackForm],
  templateUrl: './timeline-milestone.html',
  styleUrl: './timeline-milestone.css',
})
export class TimelineMilestone {
  readonly milestone = input.required<TimelineMilestoneData>();
  readonly plantId = input<string | null>(null);
  readonly expanded = input(false);
  readonly toggled = output<void>();
  readonly observationAdded = output<string>();
  readonly feedbackUpdated = output<EvaluationFeedbackDto | null>();

  readonly draft = signal('');

  readonly statusIcon = computed(() => {
    const icons: Record<TimelineStatus, string> = {
      critical: 'info',
      attention: 'warning',
      healthy: 'check_circle',
    };
    return icons[this.milestone().status];
  });

  readonly actionRecommendations = computed(() => {
    const contextual = this.milestone().contextualRecommendations ?? [];
    if (contextual.length > 0) {
      return contextual;
    }
    const protocolBody = this.milestone().protocol?.body?.trim();
    return protocolBody ? [protocolBody] : [];
  });

  readonly usesContextualRecommendations = computed(
    () => (this.milestone().contextualRecommendations?.length ?? 0) > 0,
  );

  luxLabel(value: number | null): string {
    return value == null ? '' : value.toLocaleString('es-AR');
  }

  onDraftInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  submitObservation(): void {
    const text = this.draft().trim();
    if (!text) {
      return;
    }
    this.observationAdded.emit(text);
    this.draft.set('');
  }
}
