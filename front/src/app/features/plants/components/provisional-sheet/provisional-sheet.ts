import { Component, input, output } from '@angular/core';
import { ProvisionalPlantData } from '../../plant.model';

@Component({
  imports: [],
  selector: 'app-provisional-sheet',
  styleUrl: './provisional-sheet.css',
  templateUrl: './provisional-sheet.html',
})
export class ProvisionalSheet {
  readonly plant = input.required<ProvisionalPlantData>();
  readonly continuar = output<void>();
  readonly nameChanged = output<string>();

  onContinuar(): void {
    this.continuar.emit();
  }

  onNameInput(event: Event): void {
    this.nameChanged.emit((event.target as HTMLInputElement).value);
  }
}

export { ProvisionalSheet as FichaProvisoria };
