import { Component, AfterViewInit, OnDestroy, signal, ElementRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  templateUrl: './landing.html',
  styleUrls: ['./landing.css', './landing-illustrations.css'],
})
export class Landing implements AfterViewInit, OnDestroy {
  private readonly elementRef = inject(ElementRef);
  readonly menuOpen = signal(false);
  readonly isTermsModalOpen = signal(false);
  readonly isPrivacyModalOpen = signal(false);
  readonly activeStep = signal(0);
  private readonly scrollTriggers: ScrollTrigger[] = [];

  ngAfterViewInit(): void {
    const root = this.elementRef.nativeElement as HTMLElement;
    const cards = root.querySelectorAll<HTMLElement>('.animate-on-scroll');

    cards.forEach((card: HTMLElement, index: number) => {
      let startX = 0;
      let startY = 60;
      const positionMod = index % 3;

      if (positionMod === 0) {
        startX = -70;
        startY = 0;
      } else if (positionMod === 2) {
        startX = 70;
        startY = 0;
      }

      gsap.fromTo(
        card,
        { opacity: 0, x: startX, y: startY },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration: 1.4,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 88%',
            toggleActions: 'play none none none',
          },
        }
      );
    });

    const story = root.querySelector('.steps-story') as HTMLElement | null;
    const stepElements = Array.from(root.querySelectorAll('.timeline-step'));
    const progress = root.querySelector('.steps-rail-progress') as HTMLElement | null;

    if (story && progress) {
      this.scrollTriggers.push(
        ScrollTrigger.create({
          trigger: story,
          pin: root.querySelector('.steps-stage'),
          start: 'top 80px',
          end: 'bottom bottom',
          scrub: true,
          pinSpacing: true,
          onUpdate: (trigger) => {
            const progressValue = Math.min(trigger.progress, 0.999);
            const stepIndex = Math.floor(progressValue * stepElements.length);
            this.activeStep.set(Math.min(stepIndex, stepElements.length - 1));
            gsap.set(progress, { scaleX: progressValue });
          },
        })
      );
    }
  }

  ngOnDestroy(): void {
    this.scrollTriggers.forEach((trigger) => trigger.kill());
  }

  focusStep(index: number): void {
    const root = this.elementRef.nativeElement as HTMLElement;
    const story = root.querySelector('.steps-story') as HTMLElement | null;

    if (story) {
      const maxScroll = story.offsetHeight - window.innerHeight;
      window.scrollTo({
        top: story.offsetTop + maxScroll * (index / Math.max(this.steps.length - 1, 1)),
        behavior: 'smooth',
      });
    }
    this.activeStep.set(index);
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  scrollToSection(sectionId: string, event: MouseEvent): void {
    event.preventDefault();
    this.menuOpen.set(false);
    const target = document.getElementById(sectionId);
    if (!target) return;
    window.history.pushState(null, '', `#${sectionId}`);
    target.scrollIntoView?.({ behavior: 'smooth' });
  }

  readonly benefits = [
    {
      illustration: '/illustrations/landing/ai-scan.svg',
      title: 'Escaneo IA',
      text: 'Detección visual',
      detail: '+1.400 especies',
    },
    {
      illustration: '/illustrations/landing/precise-watering.svg',
      title: 'Riego Justo',
      text: 'Humedad precisa',
      detail: 'Calibrado en ml',
    },
    {
      illustration: '/illustrations/landing/light-climate.svg',
      title: 'Luz & Clima',
      text: 'Pronóstico solar',
      detail: 'Clima en vivo',
    },
    {
      illustration: '/illustrations/landing/urban-pots.svg',
      title: 'Macetas & Balcón',
      text: 'Sustrato urbano',
      detail: '100% hogar urbano',
    },
  ];

readonly steps = [
    {
      illustration: '/illustrations/landing/step-1-sm.png',
      illustrationMd: '/illustrations/landing/step-1.jpg',
      title: 'Foto o nombre',
      text: 'Subí una foto o elegí la especie.',
    },
    {
      illustration: '/illustrations/landing/step-2.jpg',
      illustrationMd: '/illustrations/landing/step-2-md.jpg',
      title: 'Diagnóstico IA',
      text: 'Cálculo de luz y riego al instante.',
    },
    {
      illustration: '/illustrations/landing/step-3.jpg',
      illustrationMd: '/illustrations/landing/step-3-md.jpg',
      title: 'Riego a tiempo',
      text: 'Alertas exactas o sensores IoT.',
    },
  ];
  readonly plans = [
    {
      title: 'Plan Gratuito',
      price: '$ 0',
      period: 'para siempre',
      badge: '',
      premium: false,
      features: [
        'Hasta 3 macetas monitoreadas',
        'Diagnósticos por foto con IA',
        'Alertas meteorológicas locales',
      ],
      action: 'Crear cuenta gratis',
    },
    {
      title: 'Plan Premium',
      price: '$ 30.000',
      period: 'mes',
      badge: 'Sensor IoT bonificado',
      premium: true,
      features: [
        '1 sensor IoT de humedad y luz de regalo',
        'Macetas y jardineras ilimitadas',
        'Escaneos diagnósticos sin límite',
        'Automatización con mini-bombas IoT',
      ],
      action: 'Empezar con sensor incluido',
    },
  ];
}