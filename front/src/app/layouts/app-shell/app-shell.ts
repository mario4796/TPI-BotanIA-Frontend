import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { WeatherWidget } from '../../components/weather-widget/weather-widget';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, WeatherWidget],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  readonly breadcrumb = inject(ActivatedRoute).snapshot.routeConfig?.path === 'plantas'
    ? 'Catálogo'
    : 'Dashboard';
  private readonly router = inject(Router);

  readonly navigation = [
    { path: '/dashboard', label: 'Inicio', icon: 'dashboard' },
    { path: '/plantas', label: 'Mis plantas', icon: 'potted_plant' },
    { path: '/diagnostico', label: 'Diagnóstico IA', icon: 'auto_awesome' },
    { path: '/clima', label: 'Clima y cuidados', icon: 'partly_cloudy_day' },
    { path: '/calendario', label: 'Calendario', icon: 'calendar_month' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors' },
  ];

  get currentSection(): string {
    const labels: Record<string, string> = {
      '/': 'Panel general',
      '/plantas': 'Mis plantas',
      '/clima': 'Clima y cuidados',
      '/perfil': 'Mi perfil',
    };
    return labels[this.router.url.split('?')[0]] ?? 'Panel general';
  }
}
