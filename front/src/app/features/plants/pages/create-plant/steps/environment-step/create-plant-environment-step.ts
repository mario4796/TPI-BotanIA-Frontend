import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePickerModule } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputGroup } from '@openng/optimus-ui/inputgroup';
import { InputGroupAddon } from '@openng/optimus-ui/inputgroupaddon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectModule } from '@openng/optimus-ui/select';
import { CreatePlantStore } from '../../create-plant.store';

@Component({
  selector: 'app-create-plant-environment-step',
  imports: [
    FormsModule,
    SelectModule,
    InputGroup,
    InputGroupAddon,
    InputText,
    DatePickerModule,
    Dialog,
  ],
  templateUrl: './create-plant-environment-step.html',
  styleUrls: ['./create-plant-environment-step.css'],
})
export class CreatePlantEnvironmentStep {
  readonly store = inject(CreatePlantStore);
}
