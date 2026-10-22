import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, signal } from '@angular/core';
import { PLANT_TIPS, PlantTip } from '../../../../utils/plants-tips';

@Component({
  selector: 'app-analysis-loading-modal',
  templateUrl: './analysis-loading-modal.html',
  styleUrl: './analysis-loading-modal.css',
})
export class AnalysisLoadingModal implements OnInit, OnDestroy {
  @Input() title = 'Analizando tu planta';
  @Input() description = 'Gemma está revisando la imagen y preparando una ficha inicial.';
  @Input() elapsedSeconds = 0;
  @Input() cancelable = false;
  @Output() readonly cancelled = new EventEmitter<void>();

  readonly currentTip = signal<PlantTip | null>(null);
  readonly isFading = signal(false);

  private tipInterval: ReturnType<typeof setInterval> | null = null;
  private currentIndex = 0;

  ngOnInit(): void {
    if (PLANT_TIPS.length > 0) {
      this.currentIndex = Math.floor(Math.random() * PLANT_TIPS.length);
      this.currentTip.set(PLANT_TIPS[this.currentIndex]);

      this.tipInterval = setInterval(() => {
        this.rotateTip();
      }, 5000);
    }
  }

  private rotateTip(): void {
    if (PLANT_TIPS.length <= 1) return;

    this.isFading.set(true);

    setTimeout(() => {
      let newIndex;
      do {
        newIndex = Math.floor(Math.random() * PLANT_TIPS.length);
      } while (newIndex === this.currentIndex && PLANT_TIPS.length > 1);

      this.currentIndex = newIndex;
      this.currentTip.set(PLANT_TIPS[this.currentIndex]);

      this.isFading.set(false);
    }, 250); 
  }

  ngOnDestroy(): void {
    if (this.tipInterval) {
      clearInterval(this.tipInterval);
      this.tipInterval = null;
    }
  }
}