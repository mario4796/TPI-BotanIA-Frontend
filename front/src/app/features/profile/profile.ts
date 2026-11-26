import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, HostListener, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { switchMap } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStore } from '../auth/services/auth.store';
import { PlanEntitlementsStore } from '../../core/plans/plan-entitlements.store';
import { PremiumNotice } from '../../core/plans/premium-notice/premium-notice';
import { PremiumActionService } from '../../layouts/actions-premium-modal/actions-premium-modal';
import { AuthService } from '../auth/services/auth.service';
import { WeatherStore } from '../climate/services/weather.store';
import { LocationContextStore } from '../locations/services/location-context.store';
import {
  NotificationCategoryKey,
  NotificationPreferences,
  UserProfile,
} from './models/profile.model';
import { ProfileService } from './services/profile.service';
import { PushNotificationService } from '../notifications/services/push-notification.service';
import { TelegramService } from '../notifications/services/telegram.service';
import { EmailNotificationService } from '../notifications/services/email-notification.service';
import { GeographyService } from '../locations/services/geography.service';
import { LocationService } from '../locations/services/location.service';
import { Locality, Province } from '../locations/models/location.model';

type ProfileSection = 'personal' | 'notifications' | 'account';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, PremiumNotice],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private readonly authStore = inject(AuthStore);
  private readonly planEntitlements = inject(PlanEntitlementsStore, { optional: true });
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly locationContext = inject(LocationContextStore);
  private readonly weatherStore = inject(WeatherStore);
  private readonly geography = inject(GeographyService);
  private readonly locationService = inject(LocationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly premiumAction = inject(PremiumActionService);

  readonly pushService = inject(PushNotificationService);
  readonly telegramService = inject(TelegramService);
  readonly emailService = inject(EmailNotificationService);

  readonly isPremium = computed(
    () => this.planEntitlements?.isPremium() ?? this.authStore.isPremium?.() ?? false,
  );
  readonly activeSection = signal<ProfileSection>('personal');
  readonly displayName = signal<string>('');
  readonly avatarUrl = signal<string>('/profle/julian-alvarez-profile.png');
  readonly uploadingAvatar = signal<boolean>(false);
  readonly avatarMessage = signal<string | null>(null);
  readonly avatarError = signal<string | null>(null);
  readonly saving = signal<boolean>(false);
  readonly saveMessage = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly telegramLinked = signal<boolean>(false);
  readonly telegramUsername = signal<string | null>(null);
  readonly savingPreferences = signal<boolean>(false);
  readonly preferencesMessage = signal<string | null>(null);
  readonly preferencesError = signal<string | null>(null);
  readonly copiedCommand = signal<boolean>(false);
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
    {
      id: 'email',
      name: 'Correo electrónico',
      description: 'Envíos a tu correo registrado',
      icon: 'mail',
      enabled: true,
      status: 'Activo',
    },
    {
      id: 'telegram',
      name: 'Bot de Telegram',
      description: 'Recibí alertas y recordatorios en Telegram',
      icon: 'send',
      enabled: false,
      status: 'Sin vincular',
    },
  ];

  readonly notificationItems: {
    category: NotificationCategoryKey;
    name: string;
    description: string;
    icon: string;
    push: boolean;
    email: boolean;
    telegram: boolean;
  }[] = [
    {
      category: 'weather',
      name: 'Alertas meteorológicas',
      description: 'Tormentas, temperaturas extremas y eventos severos',
      icon: 'thunderstorm',
      push: true,
      email: true,
      telegram: false,
    },
    {
      category: 'plant_risks',
      name: 'Riesgos para mis plantas',
      description: 'Condiciones que pueden afectar una planta',
      icon: 'warning',
      push: true,
      email: false,
      telegram: false,
    },
    {
      category: 'watering',
      name: 'Recordatorios de riego',
      description: 'Avisos según la rutina de cada planta',
      icon: 'water_drop',
      push: true,
      email: false,
      telegram: false,
    },
    {
      category: 'maintenance',
      name: 'Fertilización, poda y trasplante',
      description: 'Tareas planificadas de mantenimiento',
      icon: 'content_cut',
      push: true,
      email: true,
      telegram: false,
    },
    {
      category: 'sensors',
      name: 'Sensores fuera de rango',
      description: 'Humedad, temperatura u otras mediciones críticas',
      icon: 'sensors',
      push: true,
      email: true,
      telegram: false,
    },
    {
      category: 'weekly_summary',
      name: 'Resumen semanal',
      description: 'Estado general de tu jardín y próximas tareas',
      icon: 'summarize',
      push: false,
      email: true,
      telegram: false,
    },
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

    this.planEntitlements?.refresh();
    this.loadNotificationPreferences();
  }

  @HostListener('window:focus')
  onWindowFocus(): void {
    if (this.telegramService.pendingLink() && !this.telegramLinked()) {
      this.refreshTelegramConnection(false);
    }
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
      section === 'notifications'
        ? 'notificaciones'
        : section === 'account'
          ? 'cuenta'
          : 'personal';
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { seccion },
      replaceUrl: true,
    });
  }

  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const photo = input.files?.[0];
    input.value = '';
    if (!photo) {
      return;
    }

    this.avatarMessage.set(null);
    this.avatarError.set(null);

    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) ||
      photo.size === 0 ||
      photo.size > 12 * 1024 * 1024
    ) {
      this.avatarError.set('Elegí una imagen JPG, PNG o WEBP de hasta 12 MB.');
      return;
    }

    this.uploadingAvatar.set(true);
    this.profileService.uploadAvatar(photo).subscribe({
      next: (updated) => {
        this.applyProfile(updated);
        this.uploadingAvatar.set(false);
        this.avatarMessage.set('Foto de perfil actualizada.');
      },
      error: (err: unknown) => {
        this.uploadingAvatar.set(false);
        this.avatarError.set(
          this.extractErrorDetail(err, 'No pudimos actualizar tu foto de perfil.'),
        );
      },
    });
  }

  saveProfile(): void {
    this.saveMessage.set(null);
    this.saveError.set(null);

    if (this.provinceId && !this.localityId) {
      this.saveError.set('Seleccioná una ciudad para la provincia elegida.');
      return;
    }

    this.saving.set(true);

    const activeLocation = this.locationContext.activeLocation();
    const locationChanged = Boolean(
      this.provinceId &&
      this.localityId &&
      (!activeLocation ||
        activeLocation.provinceGeorefId !== this.provinceId ||
        activeLocation.localityGeorefId !== this.localityId),
    );
    const desiredLocationName = this.locationName.trim() || activeLocation?.name || 'Mi domicilio';

    const locationRequest = locationChanged
      ? activeLocation
        ? this.locationService.update(activeLocation.id, {
            name: desiredLocationName,
            provinceId: this.provinceId,
            localityId: this.localityId,
            isDefault: activeLocation.isDefault,
          })
        : this.locationService.create({
            name: desiredLocationName,
            provinceId: this.provinceId,
            localityId: this.localityId,
            isDefault: true,
          })
      : null;

    (locationRequest
      ? locationRequest.pipe(
          switchMap((location) => {
            this.locationContext.select(location.id);
            return this.profileService.updateMe(
              this.buildProfileUpdateRequest(location.id, location.name),
            );
          }),
        )
      : this.profileService.updateMe(
          this.buildProfileUpdateRequest(
            this.locationContext.activeLocationId(),
            this.locationName.trim() || null,
          ),
        )
    ).subscribe({
      next: (updated) => {
        this.applyProfile(updated);
        this.locationContext.load();
        if (locationChanged) {
          this.weatherStore.refresh();
        }
        this.saving.set(false);
        this.saveMessage.set('Cambios guardados correctamente.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.saveError.set(
          this.extractErrorDetail(err, 'No pudimos guardar los cambios de tu perfil.'),
        );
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

  openTelegramPremiumModal(): void {
    this.premiumAction.open({ action: 'telegram' });
  }

  async startTelegramLink(): Promise<void> {
    if (!this.isPremium()) {
      this.openTelegramPremiumModal();
      return;
    }
    this.copiedCommand.set(false);
    this.preferencesMessage.set(null);
    this.preferencesError.set(null);
    await this.telegramService.generateLink();
  }

  async copyTelegramCommand(code: string): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(`/start ${code}`);
    this.copiedCommand.set(true);
  }

  refreshTelegramConnection(manualCheck: boolean): void {
    this.telegramService.clearFeedback();
    this.profileService.getNotificationPreferences().subscribe({
      next: (prefs) => {
        this.applyNotificationPreferences(prefs);
        if (prefs.telegramLinked) {
          this.telegramService.pendingLink.set(null);
          this.telegramService.statusMessage.set('¡Bot de Telegram vinculado correctamente!');
        } else if (manualCheck) {
          this.telegramService.errorMessage.set(
            'Todavía no detectamos el /start en Telegram. Abrí el bot y enviá el comando antes de volver a verificar.',
          );
        }
      },
      error: () => {
        if (manualCheck) {
          this.telegramService.errorMessage.set('No pudimos comprobar el estado de vinculación.');
        }
      },
    });
  }

  async unlinkTelegram(): Promise<void> {
    const ok = await this.telegramService.unlink();
    if (!ok) {
      return;
    }
    this.telegramLinked.set(false);
    this.telegramUsername.set(null);
    const telegram = this.otherChannels.find((channel) => channel.id === 'telegram');
    if (telegram) {
      telegram.enabled = false;
      telegram.status = 'Sin vincular';
    }
    this.loadNotificationPreferences();
  }

  async testTelegramNotification(): Promise<void> {
    if (!this.isPremium()) {
      this.openTelegramPremiumModal();
      return;
    }
    await this.telegramService.sendTestMessage();
  }

  isEmailChannelEnabled(): boolean {
    return Boolean(this.otherChannels.find((channel) => channel.id === 'email')?.enabled);
  }

  async testEmailNotification(): Promise<void> {
    await this.emailService.sendTestEmail();
  }

  saveNotificationPreferences(): void {
    this.savingPreferences.set(true);
    this.preferencesMessage.set(null);
    this.preferencesError.set(null);

    const emailChannel = this.otherChannels.find((c) => c.id === 'email');
    const telegramChannel = this.otherChannels.find((c) => c.id === 'telegram');

    this.profileService
      .updateNotificationPreferences({
        telegramEnabled:
          this.isPremium() && this.telegramLinked() && Boolean(telegramChannel?.enabled),
        emailEnabled: Boolean(emailChannel?.enabled ?? true),
        quietHoursEnabled: true,
        quietFrom: this.quietFrom,
        quietTo: this.quietTo,
        urgentOverride: this.urgentOverride,
        categories: this.notificationItems.map((item) => ({
          category: item.category,
          pushEnabled: item.push,
          emailEnabled: item.email,
          telegramEnabled: this.isPremium() ? item.telegram : false,
        })),
      })
      .subscribe({
        next: (updated) => {
          this.applyNotificationPreferences(updated);
          this.savingPreferences.set(false);
          this.preferencesMessage.set('Preferencias de notificaciones guardadas.');
        },
        error: () => {
          this.savingPreferences.set(false);
          this.preferencesError.set('No pudimos guardar tus preferencias de notificaciones.');
        },
      });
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
    this.syncTelegramChannelState(
      profile.telegramLinked,
      profile.telegramUsername ?? null,
      this.otherChannels[1]?.enabled ?? profile.telegramLinked,
    );
  }

  private loadNotificationPreferences(): void {
    this.profileService.getNotificationPreferences().subscribe({
      next: (prefs) => this.applyNotificationPreferences(prefs),
      error: () => undefined,
    });
  }

  private applyNotificationPreferences(prefs: NotificationPreferences): void {
    this.syncTelegramChannelState(
      prefs.telegramLinked,
      prefs.telegramUsername,
      prefs.telegramEnabled,
    );

    const emailChannel = this.otherChannels.find((channel) => channel.id === 'email');
    if (emailChannel) {
      emailChannel.enabled = prefs.emailEnabled;
      emailChannel.status = prefs.emailEnabled ? 'Activo' : 'Pausado';
    }

    this.quietFrom = prefs.quietFrom;
    this.quietTo = prefs.quietTo;
    this.urgentOverride = prefs.urgentOverride;

    for (const item of this.notificationItems) {
      const saved = prefs.categories.find((c) => c.category === item.category);
      if (saved) {
        item.push = saved.pushEnabled;
        item.email = saved.emailEnabled;
        item.telegram = saved.telegramEnabled;
      }
    }
  }

  private syncTelegramChannelState(
    linked: boolean,
    username: string | null,
    enabled: boolean,
  ): void {
    this.telegramLinked.set(linked);
    this.telegramUsername.set(username);
    const telegram = this.otherChannels.find((channel) => channel.id === 'telegram');
    if (!telegram) return;
    if (!linked) {
      telegram.enabled = false;
      telegram.status = this.isPremium() ? 'Sin vincular' : 'Exclusivo Plan Premium';
      return;
    }
    const handle = username ? `@${username}` : 'Bot vinculado';
    if (!this.isPremium()) {
      telegram.enabled = false;
      telegram.status = `${handle} · Pausado (Premium)`;
      return;
    }
    telegram.enabled = enabled;
    telegram.status = enabled ? `${handle} · Activo` : `${handle} · Pausado`;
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

  private buildProfileUpdateRequest(locationId: string | null, locationName: string | null) {
    return {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim(),
      phone: this.phone.trim() || null,
      birthDate: this.birthDate || null,
      temperatureUnit: this.temperatureUnit,
      locationId,
      locationName,
    };
  }

  private extractErrorDetail(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse && err.error && typeof err.error === 'object') {
      const payload = err.error as { detail?: unknown; mensaje?: unknown };
      if (typeof payload.detail === 'string' && payload.detail.trim()) {
        return payload.detail;
      }
      if (typeof payload.mensaje === 'string' && payload.mensaje.trim()) {
        return payload.mensaje;
      }
    }
    return fallback;
  }

  private finishLogout(): void {
    this.authStore.clearSession();
    void this.router.navigate(['/login']);
  }
}
