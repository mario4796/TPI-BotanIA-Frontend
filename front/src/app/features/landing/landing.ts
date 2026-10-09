import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TermsModalComponent } from '../terms-modal/terms-modal';
import { PrivacyModalComponent } from '../privacy-modal/privacy-modal';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, TermsModalComponent, PrivacyModalComponent],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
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
      icon: 'photo_camera',
      title: 'Escaneo IA',
      text: 'Detección visual',
      detail: '+1.400 especies',
    },
    {
      icon: 'water_drop',
      title: 'Riego Justo',
      text: 'Humedad precisa',
      detail: 'Calibrado en ml',
    },
    {
      icon: 'partly_cloudy_day',
      title: 'Luz & Clima',
      text: 'Pronóstico solar',
      detail: 'Clima en vivo',
    },
    {
      icon: 'potted_plant',
      title: 'Macetas & Balcón',
      text: 'Sustrato urbano',
      detail: '100% hogar urbano',
    },
  ];

  readonly steps = [
    { icon: 'photo_camera', title: 'Foto o nombre', text: 'Subí una foto o elegí la especie.' },
    { icon: 'psychology', title: 'Diagnóstico IA', text: 'Cálculo de luz y riego al instante.' },
    { icon: 'water_drop', title: 'Riego a tiempo', text: 'Alertas exactas o sensores IoT.' },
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