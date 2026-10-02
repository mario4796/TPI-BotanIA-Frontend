import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { filter, map, startWith } from 'rxjs';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { WeatherWidget } from '../../components/weather-widget/weather-widget';
import { ThemeService } from '../../services/theme';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, WeatherWidget],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  private readonly router = inject(Router);
  readonly themeService = inject(ThemeService);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly breadcrumb = computed(() => {
    const url = this.currentUrl();
    if (url.includes('/diagnostico')) {
      return { section: 'EXPLORACIÓN BOTÁNICA', page: 'DIAGNÓSTICO RECREATIVO' };
    }
    if (
      url.includes('/plantas/nueva') ||
      url.includes('/plantas/tipo') ||
      url.includes('/plantas/agregar')
    ) {
      return { section: 'MI JARDÍN', page: 'NUEVA PLANTA' };
    }
    if (url.includes('/plantas/metodo') || url.includes('/plantas/crear')) {
      return { section: 'MI JARDÍN', page: 'FICHA DE PLANTA' };
    }
    if (url.includes('/plantas')) {
      return { section: 'MI JARDÍN', page: 'MIS PLANTAS' };
    }
    if (url.includes('/clima')) {
      return { section: 'MI JARDÍN', page: 'CLIMA Y CUIDADOS' };
    }
    if (url.includes('/perfil')) {
      return { section: 'MI JARDÍN', page: 'MI PERFIL' };
    }
    return { section: 'MI JARDÍN', page: 'PANEL GENERAL' };
  });

  readonly navigation = [
    { path: '/inicio', label: 'Inicio', icon: 'dashboard' },
    { path: '/plantas', label: 'Mis plantas', icon: 'potted_plant', exact: true },
    { path: '/clima', label: 'Clima y cuidados', icon: 'partly_cloudy_day' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors', exact: true },
    { path: '/viveros', label: 'Viveros cercanos', icon: 'location_on', exact: true },
    { path: '/tienda', label: 'Tienda', icon: 'store', exact: true },
  ];

  readonly mobileNavigation = [
    { path: '/inicio', label: 'Inicio', icon: 'dashboard' },
    { path: '/plantas', label: 'Plantas', icon: 'potted_plant', exact: true },
    { path: '/clima', label: 'Clima', icon: 'partly_cloudy_day' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors', exact: true },
  ];

  readonly mobileMenuOpen = signal(false);
  readonly moreMenuActive = computed(() =>
    ['/viveros', '/tienda', '/producto', '/perfil'].some((path) =>
      this.currentUrl().startsWith(path),
    ),
  );

  @HostListener('document:keydown.escape')
  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((isOpen) => !isOpen);
  }

  get currentSection(): string {
    const path = this.router.url.split('?')[0];
    const labels: Record<string, string> = {
      '/inicio': 'Panel general',
      '/plantas': 'Mis plantas',
      '/plantas/nueva': 'Nueva planta',
      '/plantas/agregar': 'Nueva planta',
      '/plantas/tipo': 'Nueva planta',
      '/plantas/metodo': 'Ficha de Planta',
      '/plantas/crear': 'Crear ficha',
      '/diagnostico': 'Diagnóstico recreativo',
      '/dispositivos': 'Dispositivos',
      '/viveros': 'Viveros cercanos',
      '/clima': 'Clima y cuidados',
      '/perfil': 'Mi perfil',
      '/tienda': 'Tienda',
      '/producto': 'Detalle del producto',
    };
    return labels[path] ?? (path.startsWith('/plantas') ? 'Mis plantas' : 'Panel general');
  }
}
