import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputGroup } from '@openng/optimus-ui/inputgroup';
import { InputGroupAddon } from '@openng/optimus-ui/inputgroupaddon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { CreatePlantStore } from '../../create-plant.store';

@Component({
  selector: 'app-create-plant-identification-step',
  imports: [FormsModule, InputGroup, InputGroupAddon, InputText],
  templateUrl: './create-plant-identification-step.html',
  styleUrls: ['./create-plant-identification-step.css'],
})
export class CreatePlantIdentificationStep {
  readonly store = inject(CreatePlantStore);
}
