import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CreatePlantStore } from '../../create-plant.store';

@Component({
  selector: 'app-create-plant-identification-step',
  imports: [FormsModule],
  templateUrl: './create-plant-identification-step.html',
  styleUrls: ['./create-plant-identification-step.css'],
})
export class CreatePlantIdentificationStep {
  readonly store = inject(CreatePlantStore);
}
