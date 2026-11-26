import { Component, computed, DestroyRef, effect, HostListener, inject, OnInit, signal } from '@angular/core';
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
import { TravelModeButton } from '../../features/travel-mode/components/travel-mode-button/travel-mode-button';
import { TravelModeModal } from '../../features/travel-mode/components/travel-mode-modal/travel-mode-modal';
import { TravelModeStore } from '../../features/travel-mode/services/travel-mode.store';
import { parsePlanError } from '../../core/plans/plan-entitlements.model';
import { PlanEntitlementsStore } from '../../core/plans/plan-entitlements.store';
import {
  PremiumActionModal,
  PremiumActionService,
} from '../../layouts/actions-premium-modal/actions-premium-modal';

@Component({
  selector: 'app-shell',
  imports: [
    BreadcrumbModule,
    SelectModule,
    FormsModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    WeatherWidget,
    NotificationBell,
    TravelModeButton,
    TravelModeModal,
    PremiumActionModal,
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  readonly shelfBlooming = signal(false);
  private shelfTimer?: ReturnType<typeof setTimeout>;
  readonly snailActive = signal(false);
  readonly ladybugFlying = signal(false);
  readonly firefliesActive = signal(false);
  readonly logoCelebrating = signal(false);
  private wateringCount = 0;
  private secretBuffer = '';
  private lastSecretKeyAt = 0;
  private holdTimer?: ReturnType<typeof setTimeout>;
  private shelfHeld = false;
  private readonly surpriseTimers = new Set<ReturnType<typeof setTimeout>>();
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  readonly themeService = inject(ThemeService);
  readonly locationContext = inject(LocationContextStore);
  private readonly locationService = inject(LocationService);
  private readonly geography = inject(GeographyService);
  private readonly authStore = inject(AuthStore);
  readonly isAdmin = this.authStore.isAdmin;
  readonly planEntitlements = inject(PlanEntitlementsStore);
  private readonly profileService = inject(ProfileService);
  readonly travelModeStore = inject(TravelModeStore);
  private readonly premiumAction = inject(PremiumActionService);

  readonly locationFormOpen = signal(false);
  readonly provinces = signal<Province[]>([]);
  readonly localities = signal<Locality[]>([]);
  readonly savingLocation = signal(false);
  readonly locationFormError = signal<string | null>(null);
  readonly newLocation = signal({ name: '', provinceId: '', localityId: '' });

  readonly canAddLocation = computed(() => {
    if (this.planEntitlements.isPremium()) return true;
    const maxLocations = this.planEntitlements.maxLocations() ?? 1;
    return this.locationContext.locations().length < maxLocations;
  });

  readonly userDisplayName = computed(
    () => this.authStore.currentUser()?.displayName?.trim() || 'Mi perfil',
  );

  readonly userAvatarUrl = computed(
    () => this.authStore.currentUser()?.avatarUrl || '/profle/julian-alvarez-profile.png',
  );

  constructor() {
    effect(() => {
      const locationId = this.locationContext.activeLocationId();
      if (locationId && !this.isAdmin()) {
        this.travelModeStore.load(locationId);
      } else {
        this.travelModeStore.clear();
      }
    });
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      clearTimeout(this.shelfTimer);
      clearTimeout(this.holdTimer);
      this.surpriseTimers.forEach((timer) => clearTimeout(timer));
    });
    if (!this.isAdmin()) {
      this.locationContext.load();
      this.planEntitlements.refresh();
    }
    this.profileService.getMe().subscribe({ error: () => undefined });
  }

  waterShelf(): void {
    if (this.shelfHeld) {
      this.shelfHeld = false;
      return;
    }
    if (this.shelfBlooming()) return;
    this.shelfBlooming.set(true);
    this.wateringCount += 1;
    if (this.wateringCount % 3 === 0) {
      this.snailActive.set(true);
      this.afterSurprise(8000, () => this.snailActive.set(false));
    }
    this.shelfTimer = setTimeout(() => this.shelfBlooming.set(false), 4500);
  }

  startShelfHold(event: PointerEvent): void {
    if (!event.isPrimary || event.button !== 0) return;
    this.cancelShelfHold();
    this.shelfHeld = false;
    if (!this.themeService.isDark()) return;
    this.holdTimer = setTimeout(() => {
      this.shelfHeld = true;
      this.showFireflies();
    }, 850);
  }

  cancelShelfHold(): void {
    clearTimeout(this.holdTimer);
  }

  showFireflies(): void {
    if (!this.themeService.isDark() || this.firefliesActive()) return;
    this.firefliesActive.set(true);
    this.afterSurprise(6500, () => this.firefliesActive.set(false));
  }

  greetLadybug(): void {
    if (this.ladybugFlying()) return;
    this.ladybugFlying.set(true);
    this.afterSurprise(6000, () => this.ladybugFlying.set(false));
  }

  @HostListener('document:keydown', ['$event'])
  onSecretKey(event: KeyboardEvent): void {
    const target = event.target;
    if (
      event.ctrlKey || event.altKey || event.metaKey || event.isComposing ||
      (target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"], [role="combobox"]')))
    ) {
      this.secretBuffer = '';
      return;
    }
    if (event.repeat || event.key.length !== 1) return;
    const now = Date.now();
    if (now - this.lastSecretKeyAt > 2500) this.secretBuffer = '';
    this.lastSecretKeyAt = now;
    this.secretBuffer = (this.secretBuffer + event.key.toLowerCase()).slice(-7);
    if (this.secretBuffer === 'botania') {
      this.secretBuffer = '';
      if (this.logoCelebrating()) return;
      this.logoCelebrating.set(true);
      this.afterSurprise(3200, () => this.logoCelebrating.set(false));
    }
  }

  private afterSurprise(delay: number, action: () => void): void {
    const timer = setTimeout(() => {
      this.surpriseTimers.delete(timer);
      action();
    }, delay);
    this.surpriseTimers.add(timer);
  }

  onLocationSelection(value: string): void {
    if (value === '__add__') {
      this.openLocationForm();
      return;
    }
    this.locationContext.select(value);
  }

  openLocationForm(): void {
    if (!this.canAddLocation()) {
      const count = this.locationContext.locations().length;
      const max = this.planEntitlements.maxLocations() ?? 1;
      this.premiumAction.open({
        action: 'locations',
        currentValue: `${count} de ${max}`,
      });
      return;
    }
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
        this.planEntitlements.refresh();
      },
      error: (err: unknown) => {
        this.savingLocation.set(false);
        const planError = parsePlanError(err);
        if (planError) {
          this.locationFormOpen.set(false);
          const count = this.locationContext.locations().length;
          const max = this.planEntitlements.maxLocations() ?? 1;
          this.premiumAction.open({
            action: 'locations',
            currentValue: `${count} de ${max}`,
          });
          this.planEntitlements.refresh();
          return;
        }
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

  readonly breadcrumbHome = computed<MenuItem>(() =>
    this.isAdmin()
      ? { label: 'Administración', routerLink: '/admin' }
      : { label: 'Mi jardín', routerLink: '/inicio' },
  );

  readonly breadcrumbItems = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => {
        let route = this.activatedRoute.snapshot;
        while (route.firstChild) {
          route = route.firstChild;
        }
        const items = (route.data['breadcrumb'] as MenuItem[] | undefined) ?? [];
        const plantId = route.paramMap.get('id');
        if (!plantId) {
          return items;
        }
        return items.map((item) =>
          item.routerLink === '/ficha/:id' ? { ...item, routerLink: `/ficha/${plantId}` } : item,
        );
      }),
    ),
    { initialValue: [] as MenuItem[] },
  );

  private readonly userNavigation = [
    { path: '/inicio', label: 'Inicio', icon: 'dashboard' },
    { path: '/plantas', label: 'Mis plantas', icon: 'potted_plant', exact: true },
    { path: '/clima', label: 'Clima y cuidados', icon: 'partly_cloudy_day' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors', exact: true },
    { path: '/viveros', label: 'Viveros cercanos', icon: 'location_on', exact: true },
    { path: '/tienda', label: 'Tienda', icon: 'store', exact: true },
    { path: '/compras', label: 'Mis compras', icon: 'receipt_long', exact: true },
    { path: '/ayuda', label: 'Ayuda', icon: 'help', exact: true },
  ];

  private readonly adminNavigation = [
    { path: '/admin', label: 'Panel admin', icon: 'admin_panel_settings', exact: true },
    { path: '/admin/usuarios', label: 'Usuarios', icon: 'group', exact: true },
    { path: '/admin/consumos', label: 'Consumos API', icon: 'monitoring', exact: true },
  ];

  readonly navigation = computed(() => this.isAdmin() ? this.adminNavigation : this.userNavigation);

  private readonly userMobileNavigation = [
    { path: '/inicio', label: 'Inicio', icon: 'dashboard' },
    { path: '/plantas', label: 'Plantas', icon: 'potted_plant', exact: true },
    { path: '/clima', label: 'Clima', icon: 'partly_cloudy_day' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors', exact: true },
  ];

  readonly mobileNavigation = computed(() =>
    this.isAdmin() ? this.adminNavigation : this.userMobileNavigation,
  );

  readonly mobileMenuOpen = signal(false);

  readonly moreMenuActive = computed(() =>
    ['/viveros', '/tienda', '/producto', '/compras', '/perfil', '/admin/usuarios', '/admin/consumos'].some((path) =>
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