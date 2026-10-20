import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { filter, map, startWith } from 'rxjs';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreadcrumbModule } from '@openng/optimus-ui/breadcrumb';
import { MenuItem } from '@openng/optimus-ui/api';
import { WeatherWidget } from '../../features/climate/components/weather-widget/weather-widget';
import { ThemeService } from '../../core/services/theme/theme.service';
import { NotificationBell } from '../../features/notifications/components/notification-bell/notification-bell';

@Component({
  selector: 'app-shell',
  imports: [BreadcrumbModule, RouterOutlet, RouterLink, RouterLinkActive, WeatherWidget, NotificationBell],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  readonly themeService = inject(ThemeService);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly breadcrumbHome: MenuItem = { label: 'Mi jardín', routerLink: '/inicio' };

  readonly breadcrumbItems = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => {
        let route = this.activatedRoute.snapshot;
        while (route.firstChild) {
          route = route.firstChild;
        }
        return (route.data['breadcrumb'] as MenuItem[] | undefined) ?? [];
      }),
    ),
    { initialValue: [] as MenuItem[] },
  );

  readonly navigation = [
    { path: '/inicio', label: 'Inicio', icon: 'dashboard' },
    { path: '/plantas', label: 'Mis plantas', icon: 'potted_plant', exact: true },
    { path: '/clima', label: 'Clima y cuidados', icon: 'partly_cloudy_day' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors', exact: true },
    { path: '/viveros', label: 'Viveros cercanos', icon: 'location_on', exact: true },
    { path: '/tienda', label: 'Tienda', icon: 'store', exact: true },
    { path: '/ayuda', label: 'Ayuda', icon: 'help', exact: true },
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
}