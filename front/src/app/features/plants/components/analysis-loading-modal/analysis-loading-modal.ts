import { Component, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { PLANT_TIPS, PlantTip } from '../../../../utils/plants-tips';

@Component({
  selector: 'app-analysis-loading-modal',
  templateUrl: './analysis-loading-modal.html',
  styleUrl: './analysis-loading-modal.css',
})
export class AnalysisLoadingModal implements OnInit {
  @Input() title = 'Analizando tu planta';
  @Input() description = 'Gemma está revisando la imagen y preparando una ficha inicial.';
  @Input() elapsedSeconds = 0;
  @Input() cancelable = false;

  @Output() readonly cancelled = new EventEmitter<void>();

  readonly currentTip = signal<PlantTip | null>(null);

  ngOnInit(): void {
    if (PLANT_TIPS.length > 0) {
      const randomIndex = Math.floor(Math.random() * PLANT_TIPS.length);
      this.currentTip.set(PLANT_TIPS[randomIndex]);
    }
  }
}