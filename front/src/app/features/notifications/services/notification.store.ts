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

  readonly unreadCount = computed(() => this.items().filter((item) => !item.isRead).length);

  constructor() {
    this.loadNotifications();
  }

  // --- Lógica de Interfaz ---
  toggle(): void {
    this.panelOpenState.update((open) => !open);
    if (this.panelOpenState()) {
      this.items.update((items) => items.map((item) => ({ ...item, isRead: true })));
      this.loadNotifications(true);
    }
  }

  close(): void {
    this.panelOpenState.set(false);
  }

  // --- Comunicación con Backend ---
  loadNotifications(markAsRead = false): void {
    this.loadingState.set(true);
    this.notificationService.getActiveNotifications().subscribe({
      next: (data) => {
        this.items.set(markAsRead ? data.map((item) => ({ ...item, isRead: true })) : data);
        this.loadingState.set(false);

        if (markAsRead && data.some((item) => !item.isRead)) {
          this.notificationService.markAllAsRead().subscribe({
            error: (err) => {
              console.error('Error al marcar las notificaciones como leídas', err);
              this.items.set(data);
            }
          });
        }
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
