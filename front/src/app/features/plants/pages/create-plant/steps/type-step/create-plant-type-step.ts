import { Component, inject } from '@angular/core';
import { CreatePlantStore } from '../../create-plant.store';

@Component({
  selector: 'app-create-plant-type-step',
  templateUrl: './create-plant-type-step.html',
  styleUrls: ['./create-plant-type-step.css'],
})
export class CreatePlantTypeStep {
  readonly store = inject(CreatePlantStore);
}
