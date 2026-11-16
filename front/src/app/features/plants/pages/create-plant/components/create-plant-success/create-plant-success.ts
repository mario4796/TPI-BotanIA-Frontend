import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CreatePlantStore } from '../../create-plant.store';

@Component({
  selector: 'app-create-plant-success',
  imports: [RouterLink],
  templateUrl: './create-plant-success.html',
  styleUrls: ['./create-plant-success.css'],
})
export class CreatePlantSuccess {
  readonly store = inject(CreatePlantStore);
}
