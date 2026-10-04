import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-provisional-sheet',
  styleUrl: './provisional-sheet.css',
  templateUrl: './provisional-sheet.html',
})
export class ProvisionalSheet {
  @Output() continuar = new EventEmitter<void>();

  onContinuar(): void {
    this.continuar.emit();
  }
}

export { ProvisionalSheet as FichaProvisoria };
