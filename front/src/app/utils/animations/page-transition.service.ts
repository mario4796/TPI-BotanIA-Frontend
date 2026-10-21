import { Injectable } from '@angular/core';
import gsap from 'gsap';

export type TransitionDirection = 'forward' | 'backward';

export interface PageTransitionOptions {
  outgoingSelector: string;
  incomingSelector: string;
  direction: TransitionDirection;
  onSwitch: () => void;
  onComplete?: () => void;
}

@Injectable({
  providedIn: 'root',
})
export class PageTransitionService {
  // Tiempos calibrados para que se sienta ágil, elegante y con presencia (aprox. 0.85s total coordinado)
  private readonly exitDuration = 0.28;
  private readonly enterDuration = 0.55;
  private activeTimeline?: gsap.core.Timeline;

  transition(options: PageTransitionOptions): void {
    this.activeTimeline?.kill();

    const { outgoingSelector, incomingSelector, direction, onSwitch, onComplete } = options;
    const outgoing = document.querySelector(outgoingSelector) as HTMLElement | null;
    
    const directionMultiplier = direction === 'forward' ? 1 : -1;

    const switchView = (): void => {
      onSwitch();

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const incoming = document.querySelector(incomingSelector) as HTMLElement | null;
          if (!incoming) {
            onComplete?.();
            return;
          }

          gsap.killTweensOf(incoming);

          this.activeTimeline = gsap.timeline({
            onComplete: () => {
              gsap.set(incoming, {
                clearProps: 'transform,opacity,willChange,scale',
              });
              this.activeTimeline = undefined;
              onComplete?.();
            },
          });

          // Entrada dinámica: Viene desde más lejos con un zoom-in suave y elegante (efecto tarjeta flotante)
          this.activeTimeline.fromTo(
            incoming,
            {
              x: directionMultiplier * 70,
              y: 15,
              scale: 0.94,
              autoAlpha: 0,
              willChange: 'transform, opacity',
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              autoAlpha: 1,
              duration: this.enterDuration,
              ease: 'power4.out', // Curva de desaceleración ultra suave y premium
              clearProps: 'scale',
            }
          );
        });
      });
    };

    if (!outgoing) {
      switchView();
      return;
    }

    gsap.killTweensOf(outgoing);

    this.activeTimeline = gsap.timeline({
      onComplete: switchView,
    });

    // Salida fluida: Se encoge ligeramente hacia atrás mientras se desplaza al lateral
    this.activeTimeline.to(outgoing, {
      x: -directionMultiplier * 50,
      y: -8,
      scale: 0.96,
      autoAlpha: 0,
      duration: this.exitDuration,
      ease: 'power2.in',
    });
  }

  destroy(): void {
    this.activeTimeline?.kill();
    this.activeTimeline = undefined;
  }
}