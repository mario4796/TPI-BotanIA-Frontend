import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthStore } from '../auth/services/auth.store';
import { AuthService } from '../auth/services/auth.service';

type ProfileSection = 'personal' | 'notifications' | 'account';

@Component({
  selector: 'app-profile',
  imports: [FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile {
  private readonly authStore = inject(AuthStore);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly activeSection = signal<ProfileSection>('personal');

  firstName = 'Julián';
  lastName = 'Álvarez';
  email = 'julian.alvarez@correo.com';
  phone = '+54 11 5555 0148';
  birthDate = '1994-02-15';
  locationName = 'Casa';
  address = '';
  city = 'Buenos Aires';
  province = 'Ciudad Autónoma de Buenos Aires';
  temperatureUnit = 'Celsius (°C)';
  quietFrom = '22:00';
  quietTo = '08:00';
  weeklySummary = true;
  urgentOverride = true;

  readonly channels = [
    { id: 'push', name: 'Notificaciones push', description: 'Avisos directos en este dispositivo', icon: 'notifications', enabled: true, status: 'Activo' },
    { id: 'email', name: 'Correo electrónico', description: 'Envíos a julian.alvarez@correo.com', icon: 'mail', enabled: true, status: 'Activo' },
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

  connectTelegram(): void {
    const telegram = this.channels.find((channel) => channel.id === 'telegram');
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

  private finishLogout(): void {
    this.authStore.clearSession();
    void this.router.navigate(['/login']);
  }
}
