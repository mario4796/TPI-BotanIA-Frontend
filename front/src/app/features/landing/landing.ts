import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';


@Component({
  selector: 'app-landing',
  imports: [RouterLink ],
  templateUrl: './landing.html',
  styleUrls: ['./landing.css', './landing-illustrations.css'],
})
export class Landing {
  readonly menuOpen = signal(false);
  readonly isTermsModalOpen = signal(false);
  readonly isPrivacyModalOpen = signal(false);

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
    { illustration: '/illustrations/landing/photo-or-name.svg', title: 'Foto o nombre', text: 'Subí una foto o elegí la especie.' },
    { illustration: '/illustrations/landing/ai-diagnosis.svg', title: 'Diagnóstico IA', text: 'Cálculo de luz y riego al instante.' },
    { illustration: '/illustrations/landing/timely-watering.svg', title: 'Riego a tiempo', text: 'Alertas exactas o sensores IoT.' },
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
