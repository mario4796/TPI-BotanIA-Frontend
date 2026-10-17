import { Component, input, signal } from '@angular/core';
import { RescueStep } from '../../models/plant.model';

export type { RescueStep, RescueStepBodyPart } from '../../models/plant.model';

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
