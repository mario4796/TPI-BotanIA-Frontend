import { Component, computed, input, output, signal } from '@angular/core';
import { TimelineMilestoneData, TimelineStatus } from '../../models/plant.model';

export type {
  TimelineMilestoneData,
  TimelineObservation,
  TimelineProtocol,
  TimelineStatus,
  TimelineTelemetry,
} from '../../models/plant.model';

@Component({
  selector: 'app-timeline-milestone',
  templateUrl: './timeline-milestone.html',
  styleUrl: './timeline-milestone.css',
})
export class TimelineMilestone {
  readonly milestone = input.required<TimelineMilestoneData>();
  readonly expanded = input(false);
  readonly toggled = output<void>();
  readonly observationAdded = output<string>();

  readonly draft = signal('');
  readonly vote = signal<'yes' | 'no' | null>(null);

  readonly statusIcon = computed(() => {
    const icons: Record<TimelineStatus, string> = {
      critical: 'info',
      attention: 'warning',
      healthy: 'check_circle',
    };
    return icons[this.milestone().status];
  });

  luxLabel(value: number): string {
    return value.toLocaleString('es-AR');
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

  choose(choice: 'yes' | 'no'): void {
    if (this.vote() !== null) {
      return;
    }
    this.vote.set(choice);
  }
}
