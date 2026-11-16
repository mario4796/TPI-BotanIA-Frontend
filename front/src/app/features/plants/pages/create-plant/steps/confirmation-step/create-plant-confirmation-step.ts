import { Component, inject } from '@angular/core';
import { CreatePlantStore } from '../../create-plant.store';

@Component({
  selector: 'app-create-plant-confirmation-step',
  templateUrl: './create-plant-confirmation-step.html',
  styleUrls: ['./create-plant-confirmation-step.css'],
})
export class CreatePlantConfirmationStep {
  readonly store = inject(CreatePlantStore);
}
