import { Component, EventEmitter, Output } from '@angular/core';
@Component({
  imports: [],
  selector: 'app-ficha-provisoria',
  styleUrl: './ficha-provisoria.css',
  templateUrl: './ficha-provisoria.html',
})
export class FichaProvisoria {
  @Output() continuar = new EventEmitter<void>();

  onContinuar(): void {
    this.continuar.emit();
  }

}

