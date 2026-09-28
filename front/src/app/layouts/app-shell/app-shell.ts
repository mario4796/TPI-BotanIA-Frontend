import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { WeatherWidget } from '../../components/weather-widget/weather-widget';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, WeatherWidget],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  private readonly router = inject(Router);

  readonly navigation = [
    { path: '/', label: 'Panel general', icon: 'dashboard' },
    { path: '/plantas', label: 'Mis plantas', icon: 'potted_plant' },
    { path: '/diagnostico', label: 'Diagnóstico IA', icon: 'auto_awesome' },
    { path: '/calendario', label: 'Calendario', icon: 'calendar_month' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors' },
  ];

  readonly breadcrumb = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.currentBreadcrumb()),
    ),
    { initialValue: 'Panel general' },
  );

  readonly breadcrumbParts = computed(() =>
    (this.breadcrumb() ?? 'Panel general')
      .split(' / ')
      .map((part) => part.trim())
      .filter(Boolean),
  );

  private currentBreadcrumb(): string {
    let route = this.router.routerState.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.snapshot?.data?.['breadcrumb'] ?? 'Panel general';
  }
}
