import { Injectable, computed, inject, signal } from '@angular/core';
import { AppNotification } from '../models/notification.model';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationStore {
  private readonly notificationService = inject(NotificationService);

  // Signals de estado
  private readonly items = signal<AppNotification[]>([]);
  private readonly panelOpenState = signal(false);
  private readonly loadingState = signal(false);

  // Valores expuestos como Readonly
  readonly notifications = this.items.asReadonly();
  readonly panelOpen = this.panelOpenState.asReadonly();
  readonly loading = this.loadingState.asReadonly();

  // El backend solo devuelve las activas (no resueltas), así que todas son "no leídas"
  readonly unreadCount = computed(() => this.items().length);

  constructor() {
    this.loadNotifications();
    console.log(this.items());
  }

  // --- Lógica de Interfaz ---
  toggle(): void {
    this.panelOpenState.update((open) => !open);
    if (this.panelOpenState()) {
      this.loadNotifications(); // Refresca al abrir el panel
    }
  }

  close(): void {
    this.panelOpenState.set(false);
  }

  // --- Comunicación con Backend ---
  loadNotifications(): void {
    this.loadingState.set(true);
    this.notificationService.getActiveNotifications().subscribe({
      next: (data) => {
        this.items.set(data);
        this.loadingState.set(false);
      },
      error: (err) => {
        console.error('Error al cargar notificaciones', err);
        this.loadingState.set(false);
      }
    });
  }

  markAsResolved(id: string): void {
    // 1. Borrado optimista de la UI para que sea instantáneo
    const currentItems = this.items();
    this.items.update(current => current.filter(item => item.id !== id));

    // 2. Petición real al backend
    this.notificationService.resolveNotification(id).subscribe({
      error: (err) => {
        console.error('Error al resolver la notificación', err);
        // Si falla la red, volvemos a poner la notificación donde estaba
        this.items.set(currentItems);
      }
    });
  }

  markAllResolved(): void {
    const currentItems = this.items();
    this.items.set([]); // Optimista

    currentItems.forEach(item => {
      this.notificationService.resolveNotification(item.id).subscribe({
        error: (err) => console.error(`Fallo al resolver ${item.id}`, err)
      });
    });
    
    this.close();
  }
}