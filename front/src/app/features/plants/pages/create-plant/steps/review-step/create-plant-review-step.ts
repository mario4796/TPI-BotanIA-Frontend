import { Component, inject } from '@angular/core';
import { ProvisionalSheet } from '../../../../components/provisional-sheet/provisional-sheet';
import { CreatePlantStore } from '../../create-plant.store';

@Component({
  selector: 'app-create-plant-review-step',
  imports: [ProvisionalSheet],
  templateUrl: './create-plant-review-step.html',
  styleUrls: ['./create-plant-review-step.css'],
})
export class CreatePlantReviewStep {
  readonly store = inject(CreatePlantStore);
}
