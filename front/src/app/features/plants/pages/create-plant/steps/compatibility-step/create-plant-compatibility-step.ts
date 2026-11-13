import { Component, inject } from '@angular/core';
import { PlantCompatibility } from '../../../../components/plant-compatibility/plant-compatibility';
import { CreatePlantStore } from '../../create-plant.store';

@Component({
  selector: 'app-create-plant-compatibility-step',
  imports: [PlantCompatibility],
  templateUrl: './create-plant-compatibility-step.html',
  styleUrls: ['./create-plant-compatibility-step.css'],
})
export class CreatePlantCompatibilityStep {
  readonly store = inject(CreatePlantStore);
}
