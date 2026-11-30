import { Component, AfterViewInit, DestroyRef, signal, ElementRef, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AuthStore } from '../auth/services/auth.store';
import { LandingPremiumModal } from './landing-premium-modal';

gsap.registerPlugin(ScrollTrigger);

@Component({
  selector: 'app-landing',
  imports: [RouterLink, LandingPremiumModal],
  templateUrl: './landing.html',
  styleUrls: ['./landing.css', './landing-illustrations.css'],
})
export class Landing implements AfterViewInit {
  private readonly elementRef = inject(ElementRef);
  private readonly authStore = inject(AuthStore);
  private readonly destroyRef = inject(DestroyRef);
  readonly navSections = [
    { id: 'beneficios', label: 'Beneficios' },
    { id: 'como-funciona', label: 'Cómo funciona' },
    { id: 'kit-botania', label: 'Kit BotanIA' },
    { id: 'planes', label: 'Planes' },
  ];
  readonly activeSection = signal('');
  readonly menuOpen = signal(false);
  readonly isTermsModalOpen = signal(false);
  readonly isPrivacyModalOpen = signal(false);
  readonly isPremiumModalOpen = signal(false);
  readonly isMercadoPagoLoading = signal(false);
  readonly isAuthenticated = this.authStore.isAuthenticated;
  readonly homeRoute = computed(() =>
    this.authStore.isAdmin() ? '/admin' : '/inicio',
  );
  readonly registerLink = computed(() =>
    this.isAuthenticated() ? this.homeRoute() : '/register',
  );

  openPremiumModal(): void {
    this.isPremiumModalOpen.set(true);
  }

  closePremiumModal(): void {
    this.isPremiumModalOpen.set(false);
    this.isMercadoPagoLoading.set(false);
  }

  onContinueToMercadoPago(): void {
    // Lo conectamos a Mercado Pago más adelante
  }

  ngAfterViewInit(): void {
    const sections: HTMLElement[] = this.navSections.map(({ id }) =>
      this.elementRef.nativeElement.querySelector('#' + id)
    );
    const updateActiveSection = () => {
      const current = sections.find(section => {
        const { top, bottom } = section.getBoundingClientRect();
        return top <= 112 && bottom > 112;
      });
      this.activeSection.set(current?.id ?? '');
    };
    const layoutObserver = new ResizeObserver(updateActiveSection);
    sections.forEach(section => layoutObserver.observe(section));
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    this.destroyRef.onDestroy(() => {
      layoutObserver.disconnect();
      window.removeEventListener('scroll', updateActiveSection);
    });

    const cards = this.elementRef.nativeElement.querySelectorAll('.animate-on-scroll');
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
  }

  scrollToTop(): void {
    this.menuOpen.set(false);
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
      illustration: '/illustrations/landing/precise-watering.svg',
      title: 'Riego sin adivinanzas',
      text: 'Te avisamos los días exactos en los que tenés que regar según las necesidades de cada especie.',
      detail: 'Frecuencia personalizada',
    },
    {
      illustration: '/illustrations/landing/light-climate.svg',
      title: 'El lugar perfecto',
      text: 'Te avisamos si le falta luz o si el clima local sugiere moverla de lugar para protegerla.',
      detail: 'Alertas de sol y clima',
    },
    {
      illustration: '/illustrations/landing/urban-pots.svg',
      title: 'Hecho para tu hogar',
      text: 'Diseñado para macetas de balcón e interiores, adaptándose al ritmo de la vida urbana.',
      detail: 'Ideal para espacios reales',
    },
  ];

  readonly steps = [
    {
      image: '/landing/fotografia.webp',
      alt: 'Una persona fotografía su potus con el celular.',
      title: 'Sumá tu primera planta',
      text: 'Sacale una foto o buscá su nombre para empezar su ficha.',
    },
    {
      image: '/landing/ficha.webp',
      alt: 'Vista ilustrativa de la ficha de un potus en una tablet.',
      title: 'Conocé sus cuidados',
      text: 'Consultá qué luz prefiere tu planta y qué tener en cuenta al regarla.',
    },
    {
      image: '/landing/coleccion.webp',
      alt: 'Vista ilustrativa de una colección de plantas en BotanIA.',
      title: 'Volvé a tu jardín',
      text: 'Encontrá tus macetas en la colección y abrí la ficha que quieras consultar.',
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
        '1 domicilio con todos sus ambientes',
        'Identificación IA + 4 diagnósticos al mes',
        'Alertas y notificaciones en la web',
        'Ficha individual y calendario de riego',
        'Acceso estándar a la tienda BotanIA',
      ],
      action: 'Crear cuenta gratis',
    },
    {
      title: 'Plan Premium',
      price: '$ 8.000',
      period: 'mes',
      badge: 'Más elegido',
      premium: true,
      features: [
        'Múltiples domicilios y microclimas',
        'Escaneos y diagnósticos IA ilimitados',
        'Alertas en Telegram y anticipos de clima extremo',
        'Compatibilidad de plantas y germinación',
        '10% OFF en Kits o envío gratis en AMBA',
      ],
      action: 'Comenzar con Premium',
    },
  ];
}
