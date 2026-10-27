import { inject, Injectable, InjectionToken, OnDestroy, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HubConnection, HubConnectionBuilder, HttpError, LogLevel } from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthStore } from '../../auth/services/auth.store';
import { DeviceUpdate } from '../models/device.model';

export function deviceHubUrl(apiUrl: string): string {
  return apiUrl.replace(/\/api\/?$/, '') + '/hubs/devices';
}
export const DEVICE_HUB_FACTORY = new InjectionToken<() => HubConnection>('DEVICE_HUB_FACTORY', {
  providedIn: 'root',
  factory: () => () =>
    new HubConnectionBuilder()
      .withUrl(deviceHubUrl(environment.apiUrl), { withCredentials: true })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(LogLevel.None)
      .build(),
});

@Injectable({ providedIn: 'root' })
export class DeviceRealtimeService implements OnDestroy {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly createConnection = inject(DEVICE_HUB_FACTORY);
  readonly state = signal<'idle' | 'connecting' | 'connected' | 'reconnecting' | 'offline'>('idle');
  readonly updates = new Subject<DeviceUpdate>();
  readonly synchronized = new Subject<void>();
  private connection?: HubConnection;
  private retry?: ReturnType<typeof setTimeout>;

  start(): void {
    if (this.connection || !this.auth.isAuthenticated()) return;
    const connection = this.createConnection();
    this.connection = connection;
    connection.on('deviceUpdated', (update: DeviceUpdate) => {
      if (this.connection === connection) this.updates.next(update);
    });
    connection.onreconnecting(() => {
      if (this.connection === connection) this.state.set('reconnecting');
    });
    connection.onreconnected(() => {
      if (this.connection === connection) {
        this.state.set('connected');
        this.synchronized.next();
      }
    });
    connection.onclose(() => {
      if (this.connection === connection) {
        this.state.set('offline');
        this.schedule(connection);
      }
    });
    void this.connect(connection);
  }

  private async connect(connection: HubConnection): Promise<void> {
    if (this.connection !== connection) return;
    this.state.set('connecting');
    try {
      await connection.start();
      if (this.connection !== connection) {
        await connection.stop();
        return;
      }
      this.state.set('connected');
      this.synchronized.next();
    } catch (error) {
      if (this.connection !== connection) return;
      this.state.set('offline');
      if (error instanceof HttpError && error.statusCode === 401) {
        this.auth.clearSession();
        void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      } else this.schedule(connection);
    }
  }
  private schedule(connection: HubConnection): void {
    clearTimeout(this.retry);
    this.retry = setTimeout(() => void this.connect(connection), 10000);
  }
  stop(): void {
    clearTimeout(this.retry);
    const connection = this.connection;
    this.connection = undefined;
    if (connection) {
      connection.off('deviceUpdated');
      void connection.stop().catch(() => undefined);
    }
    this.state.set('idle');
  }
  ngOnDestroy(): void {
    this.stop();
    this.updates.complete();
    this.synchronized.complete();
  }
}
