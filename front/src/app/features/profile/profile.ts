import { Component, effect, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { switchMap } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStore } from '../auth/services/auth.store';
import { AuthService } from '../auth/services/auth.service';
import { LocationContextStore } from '../locations/services/location-context.store';
import { UserProfile } from './models/profile.model';
import { ProfileService } from './services/profile.service';
import { PushNotificationService } from '../notifications/services/push-notification.service';
import { GeographyService } from '../locations/services/geography.service';
import { LocationService } from '../locations/services/location.service';
import { Locality, Province } from '../locations/models/location.model';

type ProfileSection = 'personal' | 'notifications' | 'account';

@Component({
  selector: 'app-profile',
  imports: [FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private readonly authStore = inject(AuthStore);
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly locationContext = inject(LocationContextStore);
  private readonly geography = inject(GeographyService);
  private readonly locationService = inject(LocationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly pushService = inject(PushNotificationService);

  readonly activeSection = signal<ProfileSection>('personal');
  readonly displayName = signal<string>('');
  readonly avatarUrl = signal<string>('/profle/julian-alvarez-profile.png');
  readonly saving = signal<boolean>(false);
  readonly saveMessage = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly provinces = signal<Province[]>([]);
  readonly localities = signal<Locality[]>([]);

  firstName = '';
  lastName = '';
  email = '';
  phone = '';
  birthDate = '';
  locationName = '';
  address = '';
  city = '';
  province = '';
  provinceId = '';
  localityId = '';
  temperatureUnit = 'Celsius (°C)';
  quietFrom = '22:00';
  quietTo = '08:00';
  weeklySummary = true;
  urgentOverride = true;

  readonly otherChannels = [
    { id: 'email', name: 'Correo electrónico', description: 'Envíos a tu correo registrado', icon: 'mail', enabled: true, status: 'Activo' },
    { id: 'telegram', name: 'Bot de Telegram', description: 'Recibí alertas y recordatorios en Telegram', icon: 'send', enabled: false, status: 'Sin vincular' },
  ];

  readonly notificationItems = [
    { name: 'Alertas meteorológicas', description: 'Tormentas, temperaturas extremas y eventos severos', icon: 'thunderstorm', push: true, email: true, telegram: false },
    { name: 'Riesgos para mis plantas', description: 'Condiciones que pueden afectar una planta', icon: 'warning', push: true, email: false, telegram: false },
    { name: 'Recordatorios de riego', description: 'Avisos según la rutina de cada planta', icon: 'water_drop', push: true, email: false, telegram: false },
    { name: 'Fertilización, poda y trasplante', description: 'Tareas planificadas de mantenimiento', icon: 'content_cut', push: true, email: true, telegram: false },
    { name: 'Sensores fuera de rango', description: 'Humedad, temperatura u otras mediciones críticas', icon: 'sensors', push: true, email: true, telegram: false },
    { name: 'Resumen semanal', description: 'Estado general de tu jardín y próximas tareas', icon: 'summarize', push: false, email: true, telegram: false },
  ];

  constructor() {
    this.prefillFromSession();

    effect(() => {
      const activeLocation = this.locationContext.activeLocation();
      if (activeLocation) {
        this.locationName = activeLocation.name;
        this.city = activeLocation.city;
        this.province = activeLocation.province;
      }
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const section = params.get('seccion');
      if (section === 'notificaciones') {
        this.activeSection.set('notifications');
        return;
      }
      if (section === 'cuenta') {
        this.activeSection.set('account');
        return;
      }
      if (section === 'personal') {
        this.activeSection.set('personal');
      }
    });
  }

  ngOnInit(): void {
    this.geography.getProvinces().subscribe({
      next: (provinces) => this.provinces.set(provinces),
    });
    this.profileService.getMe().subscribe({
      next: (profile) => this.applyProfile(profile),
      error: () => undefined,
    });
  }

  onProvinceChange(provinceId: string): void {
    this.provinceId = provinceId;
    this.localityId = '';
    this.city = '';
    if (!provinceId) {
      this.localities.set([]);
      return;
    }
    this.geography.getLocalities(provinceId).subscribe({
      next: (localities) => this.localities.set(localities),
    });
  }

  onLocalityChange(localityId: string): void {
    this.localityId = localityId;
    const locality = this.localities().find((item) => item.id === localityId);
    this.city = locality?.name ?? '';
  }

  currentClimateLocationLabel(): string {
    if (this.city && this.province) {
      return `${this.city}, ${this.province}`;
    }
    return this.city || this.province || 'Sin ubicación configurada';
  }

  selectSection(section: ProfileSection): void {
    this.activeSection.set(section);
    const seccion =
      section === 'notifications' ? 'notificaciones' : section === 'account' ? 'cuenta' : 'personal';
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { seccion },
      replaceUrl: true,
    });
  }

  saveProfile(): void {
    this.saving.set(true);
    this.saveMessage.set(null);
    this.saveError.set(null);

    const activeLocation = this.locationContext.activeLocation();
    const locationRequest = this.provinceId && this.localityId
      && (!activeLocation
        || activeLocation.provinceGeorefId !== this.provinceId
        || activeLocation.localityGeorefId !== this.localityId)
      ? this.locationService.create({
          name: this.locationName.trim() || 'Mi domicilio',
          provinceId: this.provinceId,
          localityId: this.localityId,
          isDefault: true,
        })
      : null;

    (locationRequest
      ? locationRequest.pipe(switchMap((location) => {
          this.locationContext.select(location.id);
          return this.profileService.updateMe({
            firstName: this.firstName.trim(),
            lastName: this.lastName.trim(),
            email: this.email.trim(),
            phone: this.phone.trim() || null,
            birthDate: this.birthDate || null,
            temperatureUnit: this.temperatureUnit,
            locationId: location.id,
            locationName: this.locationName.trim() || null,
          });
        }))
      : this.profileService.updateMe({
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        email: this.email.trim(),
        phone: this.phone.trim() || null,
        birthDate: this.birthDate || null,
        temperatureUnit: this.temperatureUnit,
        locationId: this.locationContext.activeLocationId(),
        locationName: this.locationName.trim() || null,
      }))
      .subscribe({
        next: (updated) => {
          this.applyProfile(updated);
          this.locationContext.load();
          this.saving.set(false);
          this.saveMessage.set('Cambios guardados correctamente.');
        },
        error: () => {
          this.saving.set(false);
          this.saveError.set('No pudimos guardar los cambios de tu perfil.');
        },
      });
  }

  async togglePush(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (input.checked) {
      const success = await this.pushService.subscribe();
      if (!success) {
        input.checked = false;
      }
    } else {
      await this.pushService.unsubscribe();
    }
  }

  async testPushNotification(): Promise<void> {
    await this.pushService.sendTestNotification();
  }

  connectTelegram(): void {
    const telegram = this.otherChannels.find((channel) => channel.id === 'telegram');
    if (!telegram) return;
    telegram.enabled = true;
    telegram.status = 'Vinculado (demo)';
    this.notificationItems.forEach((item) => item.telegram = item.name === 'Alertas meteorológicas' || item.name === 'Sensores fuera de rango');
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => this.finishLogout(),
      error: () => this.finishLogout(),
    });
  }

  private prefillFromSession(): void {
    const user = this.authStore.currentUser();
    if (user) {
      const [first, ...rest] = (user.displayName ?? '').trim().split(/\s+/);
      this.firstName = first ?? '';
      this.lastName = rest.join(' ');
      this.email = user.email ?? '';
      this.phone = user.phone ?? '';
      this.birthDate = user.birthDate ?? '';
      this.temperatureUnit =
        user.temperatureUnit === 'fahrenheit' ? 'Fahrenheit (°F)' : 'Celsius (°C)';
      this.displayName.set(user.displayName?.trim() || 'Mi cuenta');
      if (user.avatarUrl) {
        this.avatarUrl.set(user.avatarUrl);
      }
      this.updateEmailChannelDescription(this.email);
    }

    const activeLocation = this.locationContext.activeLocation();
    if (activeLocation) {
      this.locationName = activeLocation.name;
      this.city = activeLocation.city;
      this.province = activeLocation.province;
      this.provinceId = activeLocation.provinceGeorefId;
      this.localityId = activeLocation.localityGeorefId;
      this.loadLocalities(activeLocation.provinceGeorefId);
    }
  }

  private applyProfile(profile: UserProfile): void {
    this.firstName = profile.firstName;
    this.lastName = profile.lastName;
    this.email = profile.email;
    this.phone = profile.phone ?? '';
    this.birthDate = profile.birthDate ?? '';
    this.temperatureUnit =
      profile.temperatureUnit === 'fahrenheit' ? 'Fahrenheit (°F)' : 'Celsius (°C)';
    this.displayName.set(profile.displayName || `${profile.firstName} ${profile.lastName}`.trim());
    this.avatarUrl.set(profile.avatarUrl || '/profle/julian-alvarez-profile.png');

    const activeLocation = this.locationContext.activeLocation();
    this.locationName = activeLocation?.name ?? profile.locationName ?? '';
    this.city = activeLocation?.city ?? profile.city ?? '';
    this.province = activeLocation?.province ?? profile.province ?? '';
    this.provinceId = activeLocation?.provinceGeorefId ?? profile.provinceGeorefId ?? '';
    this.localityId = activeLocation?.localityGeorefId ?? profile.localityGeorefId ?? '';
    if (this.provinceId) this.loadLocalities(this.provinceId);

    this.updateEmailChannelDescription(profile.email);

    if (profile.telegramLinked) {
      const telegram = this.otherChannels.find((channel) => channel.id === 'telegram');
      if (telegram) {
        telegram.enabled = true;
        telegram.status = 'Activo';
      }
    }
  }

  private loadLocalities(provinceId: string): void {
    this.geography.getLocalities(provinceId).subscribe({
      next: (localities) => this.localities.set(localities),
    });
  }

  private updateEmailChannelDescription(email: string): void {
    const emailChannel = this.otherChannels.find((channel) => channel.id === 'email');
    if (emailChannel && email) {
      emailChannel.description = `Envíos a ${email}`;
    }
  }

  private finishLogout(): void {
    this.authStore.clearSession();
    void this.router.navigate(['/login']);
  }
}
