import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
import { SelectModule } from '@openng/optimus-ui/select';
import { WeatherWidget } from '../../features/climate/components/weather-widget/weather-widget';
import { ThemeService } from '../../core/services/theme/theme.service';
import { NotificationBell } from '../../features/notifications/components/notification-bell/notification-bell';
import { LocationContextStore } from '../../features/locations/services/location-context.store';
import { LocationService } from '../../features/locations/services/location.service';
import { GeographyService } from '../../features/locations/services/geography.service';
import { Locality, Province } from '../../features/locations/models/location.model';
import { AuthStore } from '../../features/auth/services/auth.store';
import { ProfileService } from '../../features/profile/services/profile.service';

@Component({
  selector: 'app-shell',
  imports: [BreadcrumbModule, SelectModule, FormsModule, RouterOutlet, RouterLink, RouterLinkActive, WeatherWidget, NotificationBell],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell implements OnInit {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  readonly themeService = inject(ThemeService);
  readonly locationContext = inject(LocationContextStore);
  private readonly locationService = inject(LocationService);
  private readonly geography = inject(GeographyService);
  private readonly authStore = inject(AuthStore);
  private readonly profileService = inject(ProfileService);
  readonly locationFormOpen = signal(false);
  readonly provinces = signal<Province[]>([]);
  readonly localities = signal<Locality[]>([]);
  readonly savingLocation = signal(false);
  readonly locationFormError = signal<string | null>(null);
  readonly newLocation = signal({ name: '', provinceId: '', localityId: '' });

  readonly userDisplayName = computed(
    () => this.authStore.currentUser()?.displayName?.trim() || 'Mi perfil',
  );

  readonly userAvatarUrl = computed(
    () => this.authStore.currentUser()?.avatarUrl || '/profle/julian-alvarez-profile.png',
  );

  ngOnInit(): void {
    this.locationContext.load();
    this.profileService.getMe().subscribe({ error: () => undefined });
  }

  onLocationSelection(value: string): void {
    if (value === '__add__') {
      this.openLocationForm();
      return;
    }
    this.locationContext.select(value);
  }

  openLocationForm(): void {
    this.locationFormOpen.set(true);
    this.locationFormError.set(null);
    if (this.provinces().length === 0) {
      this.geography.getProvinces().subscribe({
        next: (provinces) => this.provinces.set(provinces),
        error: () => this.locationFormError.set('No pudimos cargar las provincias.'),
      });
    }
  }

  closeLocationForm(): void {
    this.locationFormOpen.set(false);
  }

  updateNewLocation(field: 'name' | 'provinceId' | 'localityId', value: string): void {
    this.newLocation.update((current) => ({ ...current, [field]: value }));
    if (field === 'provinceId') {
      this.newLocation.update((current) => ({ ...current, localityId: '' }));
      this.localities.set([]);
      if (value) {
        this.geography.getLocalities(value).subscribe({
          next: (localities) => this.localities.set(localities),
          error: () => this.locationFormError.set('No pudimos cargar las localidades.'),
        });
      }
    }
  }

  saveLocation(): void {
    const value = this.newLocation();
    if (!value.name.trim() || !value.provinceId || !value.localityId) {
      this.locationFormError.set('Completá el nombre, la provincia y la localidad.');
      return;
    }
    this.savingLocation.set(true);
    this.locationService.create({ ...value, name: value.name.trim() }).subscribe({
      next: (location) => {
        this.savingLocation.set(false);
        this.locationFormOpen.set(false);
        this.newLocation.set({ name: '', provinceId: '', localityId: '' });
        this.locationContext.load();
        this.locationContext.select(location.id);
      },
      error: () => {
        this.savingLocation.set(false);
        this.locationFormError.set('No pudimos guardar el domicilio.');
      },
    });
  }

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
