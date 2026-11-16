import { Component, ElementRef, inject, OnDestroy } from '@angular/core';
import { StepperModule } from '@openng/optimus-ui/stepper';
import gsap from 'gsap';

import { AnalysisLoadingModal } from '../../components/analysis-loading-modal/analysis-loading-modal';
import { CreatePlantCompatibilityStep } from './steps/compatibility-step/create-plant-compatibility-step';
import { CreatePlantConfirmationStep } from './steps/confirmation-step/create-plant-confirmation-step';
import { CreatePlantEnvironmentStep } from './steps/environment-step/create-plant-environment-step';
import { CreatePlantIdentificationStep } from './steps/identification-step/create-plant-identification-step';
import { CreatePlantReviewStep } from './steps/review-step/create-plant-review-step';
import { CreatePlantTypeStep } from './steps/type-step/create-plant-type-step';
import { CreatePlantSuccess } from './components/create-plant-success/create-plant-success';
import { CreatePlantStore } from './create-plant.store';

@Component({
  selector: 'app-create-plant',
  imports: [
    StepperModule,
    AnalysisLoadingModal,
    CreatePlantTypeStep,
    CreatePlantIdentificationStep,
    CreatePlantReviewStep,
    CreatePlantEnvironmentStep,
    CreatePlantCompatibilityStep,
    CreatePlantConfirmationStep,
    CreatePlantSuccess,
  ],
  providers: [CreatePlantStore],
  templateUrl: './create-plant.html',
  styleUrls: ['./create-plant.css'],
})
export class CreatePlant implements OnDestroy {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  readonly store = inject(CreatePlantStore);

  private isStepAnimating = false;
  private activeStepTimeline?: gsap.core.Timeline;

  constructor() {
    this.store.onNavigateToStep = (step) => this.goTo(step);
  }

  onStepperValueChange(step: number | undefined): void {
    if (typeof step === 'number') {
      this.goTo(step);
    }
  }

  goTo(step: number): void {
    const currentStep = this.store.activeStep();
    if (step === currentStep || this.isStepAnimating) {
      return;
    }

    const shell = this.elementRef.nativeElement.querySelector(
      '.stepper-shell',
    ) as HTMLElement | null;

    if (!shell) {
      this.store.activeStep.set(step);
      return;
    }

    const getVisibleStep = (): HTMLElement | null => {
      const elements = shell.querySelectorAll('.step-content');
      return (
        (Array.from(elements).find((element) => element.getClientRects().length > 0) as
          HTMLElement | undefined) ?? null
      );
    };

    const currentContent = getVisibleStep();
    if (!currentContent) {
      this.store.activeStep.set(step);
      return;
    }

    const forward = step > currentStep;
    const exitX = forward ? -35 : 35;
    const enterX = forward ? 35 : -35;

    this.isStepAnimating = true;
    this.activeStepTimeline?.kill();
    gsap.killTweensOf(currentContent);

    this.activeStepTimeline = gsap.timeline({
      onComplete: () => {
        this.store.activeStep.set(step);
        const stepperShellTop = shell.getBoundingClientRect().top + window.pageYOffset - 20;
        window.scrollTo({
          top: Math.max(0, stepperShellTop),
          behavior: 'smooth',
        });

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const nextContent = getVisibleStep();
            if (!nextContent) {
              this.isStepAnimating = false;
              this.activeStepTimeline = undefined;
              return;
            }

            gsap.killTweensOf(nextContent);
            this.activeStepTimeline = gsap.timeline({
              onComplete: () => {
                gsap.set(nextContent, {
                  clearProps: 'transform,opacity,visibility',
                });
                this.isStepAnimating = false;
                this.activeStepTimeline = undefined;
              },
            });

            this.activeStepTimeline.fromTo(
              nextContent,
              {
                x: enterX,
                autoAlpha: 0,
              },
              {
                x: 0,
                autoAlpha: 1,
                duration: 0.46,
                ease: 'power3.out',
              },
            );
          });
        });
      },
    });

    this.activeStepTimeline.to(currentContent, {
      x: exitX,
      autoAlpha: 0,
      duration: 0.32,
      ease: 'power2.in',
    });
  }

  ngOnDestroy(): void {
    this.activeStepTimeline?.kill();
    this.activeStepTimeline = undefined;
    this.isStepAnimating = false;
  }
}
