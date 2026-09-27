import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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

  readonly navigation = [
    { path: '/dashboard', label: 'Inicio', icon: 'dashboard' },
    { path: '/plantas', label: 'Mis plantas', icon: 'potted_plant' },
    { path: '/diagnostico', label: 'Diagnóstico IA', icon: 'auto_awesome' },
    { path: '/calendario', label: 'Calendario', icon: 'calendar_month' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors' },
  ];
}
