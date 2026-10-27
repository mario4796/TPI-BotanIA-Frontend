import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface VapidPublicKeyResponse {
  publicKey: string;
}

export interface PushTestResponse {
  success: boolean;
  sentCount: number;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class PushNotificationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/push`;

  // Signals de estado reactivo
  readonly isSupported = signal<boolean>(false);
  readonly permission = signal<NotificationPermission>('default');
  readonly isSubscribed = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly statusMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  constructor() {
    this.checkSupport();
    if (this.isSupported()) {
      void this.checkExistingSubscription();
    }
  }

  /**
   * Verifica si el navegador soporta Service Workers y Push API.
   */
  private checkSupport(): void {
    const supported =
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;

    this.isSupported.set(supported);
    if (supported) {
      this.permission.set(Notification.permission);
    }
  }

  /**
   * Revisa si el dispositivo ya tiene una suscripción Push activa.
   */
  async checkExistingSubscription(): Promise<boolean> {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        this.isSubscribed.set(false);
        return false;
      }

      const subscription = await registration.pushManager.getSubscription();
      const active = !!subscription;
      this.isSubscribed.set(active);
      this.permission.set(Notification.permission);
      return active;
    } catch (err) {
      console.warn('[PushNotificationService] Error al verificar suscripción existente:', err);
      this.isSubscribed.set(false);
      return false;
    }
  }

  /**
   * Registra el Service Worker y suscribe el navegador a notificaciones Web Push.
   */
  async subscribe(): Promise<boolean> {
    if (!this.isSupported()) {
      this.errorMessage.set('Tu navegador no soporta notificaciones Web Push.');
      return false;
    }

    this.isLoading.set(true);
    this.statusMessage.set(null);
    this.errorMessage.set(null);

    try {
      // 1. Pedir permiso al usuario
      const permission = await Notification.requestPermission();
      this.permission.set(permission);

      if (permission !== 'granted') {
        this.isLoading.set(false);
        if (permission === 'denied') {
          this.errorMessage.set(
            'Permiso denegado. Para recibir notificaciones, habilitá los permisos del sitio desde la barra del navegador.'
          );
        }
        return false;
      }

      // 2. Registrar el Service Worker y esperar a que esté activo
      const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;

      // 3. Obtener la clave pública VAPID del backend
      const vapidData = await firstValueFrom(
        this.http.get<VapidPublicKeyResponse>(`${this.apiUrl}/public-key`, { withCredentials: true })
      );

      const applicationServerKey = this.urlBase64ToUint8Array(vapidData.publicKey);

      // Si ya existía una suscripción previa en el navegador, desuscribirla para asegurar un registro limpio
      const existingSub = await registration.pushManager.getSubscription();
      if (existingSub) {
        try {
          await existingSub.unsubscribe();
        } catch {
          // Continuar si la previa ya no era válida
        }
      }

      // 4. Suscribir el navegador con el PushManager
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as BufferSource
      });

      // 5. Extraer claves criptográficas
      const p256dhKey = subscription.getKey('p256dh');
      const authKey = subscription.getKey('auth');

      const p256dh = p256dhKey ? this.arrayBufferToBase64(p256dhKey) : '';
      const auth = authKey ? this.arrayBufferToBase64(authKey) : '';

      // 6. Enviar suscripción a la API de BotanIA
      const payload = {
        endpoint: subscription.endpoint,
        keys: {
          p256dh,
          auth
        },
        userAgent: navigator.userAgent
      };

      await firstValueFrom(
        this.http.post(`${this.apiUrl}/subscribe`, payload, { withCredentials: true })
      );

      this.isSubscribed.set(true);
      this.statusMessage.set('¡Notificaciones push activadas con éxito en este dispositivo!');
      this.isLoading.set(false);
      return true;
    } catch (err: any) {
      console.error('[PushNotificationService] Error al suscribirse a Push:', err);
      if (err?.name === 'AbortError') {
        this.errorMessage.set(
          'El servicio push del navegador falló al conectar. Si usás Brave, asegurate de tener activado "Usar servicios de Google para mensajería push" en brave://settings/privacy y reiniciá el navegador.'
        );
      } else {
        this.errorMessage.set('Ocurrió un error al intentar activar las notificaciones.');
      }
      this.isLoading.set(false);
      return false;
    }
  }

  /**
   * Cancela la suscripción Push en el navegador y en el backend.
   */
  async unsubscribe(): Promise<boolean> {
    if (!this.isSupported()) return false;

    this.isLoading.set(true);
    this.statusMessage.set(null);
    this.errorMessage.set(null);

    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          const endpoint = subscription.endpoint;
          await subscription.unsubscribe();

          await firstValueFrom(
            this.http.post(`${this.apiUrl}/unsubscribe`, JSON.stringify(endpoint), {
              headers: { 'Content-Type': 'application/json' },
              withCredentials: true
            })
          );
        }
      }

      this.isSubscribed.set(false);
      this.statusMessage.set('Notificaciones push desactivadas en este dispositivo.');
      this.isLoading.set(false);
      return true;
    } catch (err) {
      console.error('[PushNotificationService] Error al desuscribirse de Push:', err);
      this.errorMessage.set('Ocurrió un error al desactivar las notificaciones.');
      this.isLoading.set(false);
      return false;
    }
  }

  /**
   * Alterna el estado de la suscripción (activar/desactivar).
   */
  async toggleSubscription(): Promise<boolean> {
    if (this.isSubscribed()) {
      return await this.unsubscribe();
    } else {
      return await this.subscribe();
    }
  }

  /**
   * Envía una notificación push de prueba al usuario actual llamando al backend.
   */
  async sendTestNotification(): Promise<PushTestResponse> {
    this.isLoading.set(true);
    this.statusMessage.set(null);
    this.errorMessage.set(null);

    try {
      const response = await firstValueFrom(
        this.http.post<PushTestResponse>(`${this.apiUrl}/test`, {}, { withCredentials: true })
      );

      if (response.success) {
        this.statusMessage.set(response.message);
      } else {
        this.errorMessage.set(response.message);
      }

      this.isLoading.set(false);
      return response;
    } catch (err: unknown) {
      console.error('[PushNotificationService] Error al enviar notificación de prueba:', err);
      const msg = 'No se pudo enviar la notificación de prueba. Asegurate de tener la sesión iniciada y las notificaciones activas.';
      this.errorMessage.set(msg);
      this.isLoading.set(false);
      return { success: false, sentCount: 0, message: msg };
    }
  }

  /**
   * Convierte clave Base64 URL-safe a Uint8Array.
   */
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  /**
   * Convierte ArrayBuffer a Base64 string estándar.
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
}
