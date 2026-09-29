import { Component, computed, input, output, signal } from '@angular/core';

export type TimelineStatus = 'critical' | 'attention' | 'healthy';

export interface TimelineObservation {
  id: string;
  author: string;
  timeLabel: string;
  text: string;
}

export interface TimelineProtocol {
  title: string;
  body: string;
}

export interface TimelineTelemetry {
  humidity: number;
  lux: number;
  temperature: number;
}

export interface TimelineMilestoneData {
  id: string;
  status: TimelineStatus;
  title: string;
  dateLabel: string;
  time: string;
  source: string;
  actionBadge?: string;
  extraBadge?: string;
  description: string;
  protocol?: TimelineProtocol;
  observations: TimelineObservation[];
  helpfulYes: number;
  helpfulNo: number;
  telemetry: TimelineTelemetry;
  hasPhoto: boolean;
  photoUrl?: string;
  photoCaption?: string;
  observationPlaceholder: string;
}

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
