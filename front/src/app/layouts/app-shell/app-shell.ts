import { Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { WeatherWidget } from '../../components/weather-widget/weather-widget';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, WeatherWidget],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  private readonly router = inject(Router);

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
    if (url.includes('/plantas')) {
      return { section: 'MI JARDÍN', page: 'NUEVA PLANTA' };
    }
    return { section: 'MI JARDÍN', page: 'PANEL GENERAL' };
  });

  readonly navigation = [
    { path: '/inicio', label: 'Inicio', icon: 'dashboard' },
    { path: '/plantas', label: 'Mis plantas', icon: 'potted_plant' },
    { path: '/plantas/metodo', label: 'Ficha de Planta', icon: 'description', exact: true },
    { path: '/clima', label: 'Clima y cuidados', icon: 'partly_cloudy_day' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors', exact: true },
    { path: '/viveros', label: 'Viveros cercanos', icon: 'location_on', exact: true },
    { path: '/tienda', label: 'Tienda', icon: 'storefront', exact: true },
  ];
  get currentSection(): string {
    const labels: Record<string, string> = {
      '/inicio': 'Panel general',
      '/plantas': 'Mis plantas',
      '/clima': 'Clima y cuidados',
      '/perfil': 'Mi perfil',
    };
    return labels[this.router.url.split('?')[0]] ?? 'Panel general';
  }
}
