import { Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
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
    { path: '/', label: 'Inicio', icon: 'grid_view', exact: true },
    { path: '/plantas', label: 'Mis Plantas', icon: 'psychiatry', exact: false },
    { path: '/plantas/metodo', label: 'Ficha de Planta', icon: 'description', exact: true },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors', exact: true },
    { path: '/viveros', label: 'Viveros cercanos', icon: 'location_on', exact: true },
    { path: '/tienda', label: 'Tienda', icon: 'storefront', exact: true },
  ];
}
