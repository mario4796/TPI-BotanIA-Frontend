import { Component, input, signal } from '@angular/core';

export interface RescueStepBodyPart {
  text: string;
  emph?: boolean;
}

export interface RescueStep {
  id: string;
  number: string;
  category: string;
  tone: 'urgent' | 'neutral' | 'care';
  icon: string;
  title: string;
  body: RescueStepBodyPart[];
  tip: string;
}

@Component({
  selector: 'app-rescue-step-card',
  templateUrl: './rescue-step-card.html',
  styleUrl: './rescue-step-card.css',
})
export class RescueStepCard {
  readonly step = input.required<RescueStep>();
  readonly vote = signal<'yes' | 'no' | null>(null);

  choose(choice: 'yes' | 'no'): void {
    this.vote.update((current) => (current === choice ? null : choice));
  }
}
