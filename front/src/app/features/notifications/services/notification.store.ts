import { Injectable, computed, inject, signal } from '@angular/core';
import { apiErrorMessage } from '../../../core/http/api-error';
import { UserNoticeService } from '../../../core/errors/user-notice.service';
import { AppNotification } from '../models/notification.model';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root',
})
export class NotificationStore {
  private readonly notificationService = inject(NotificationService);
  private readonly notices = inject(UserNoticeService);

  // Signals de estado
  private readonly items = signal<AppNotification[]>([]);
  private readonly panelOpenState = signal(false);
  private readonly loadingState = signal(false);
  private readonly loadErrorState = signal<string | null>(null);

  // Valores expuestos como Readonly
  readonly notifications = this.items.asReadonly();
  readonly panelOpen = this.panelOpenState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly loadError = this.loadErrorState.asReadonly();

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
    this.loadErrorState.set(null);
    this.notificationService.getActiveNotifications().subscribe({
      next: (data) => {
        this.items.set(markAsRead ? data.map((item) => ({ ...item, isRead: true })) : data);
        this.loadingState.set(false);

        if (markAsRead && data.some((item) => !item.isRead)) {
          this.notificationService.markAllAsRead().subscribe({
            error: (err) => {
              console.error('Error al marcar las notificaciones como leídas', err);
              this.items.set(data);
              this.notices.show(
                apiErrorMessage(
                  err,
                  'No pudimos actualizar las notificaciones. Intentá nuevamente.',
                ),
              );
            },
          });
        }
      },
      error: (err) => {
        console.error('Error al cargar notificaciones', err);
        this.loadErrorState.set(
          apiErrorMessage(err, 'No pudimos cargar las notificaciones. Intentá nuevamente.'),
        );
        this.loadingState.set(false);
      },
    });
  }

  markAsResolved(id: string): void {
    // 1. Borrado optimista de la UI para que sea instantáneo
    const currentItems = this.items();
    this.items.update((current) => current.filter((item) => item.id !== id));

    // 2. Petición real al backend
    this.notificationService.resolveNotification(id).subscribe({
      error: (err) => {
        console.error('Error al resolver la notificación', err);
        this.items.set(currentItems);
        this.notices.show(
          apiErrorMessage(err, 'No pudimos actualizar la notificación. Intentá nuevamente.'),
        );
      },
    });
  }

  markAllResolved(): void {
    const currentItems = this.items();
    this.items.set([]);
    this.close();

    let notified = false;
    currentItems.forEach((item) => {
      this.notificationService.resolveNotification(item.id).subscribe({
        error: (err) => {
          console.error(`Fallo al resolver ${item.id}`, err);
          this.items.set(currentItems);
          if (notified) return;
          notified = true;
          this.notices.show(
            apiErrorMessage(err, 'No pudimos actualizar las notificaciones. Intentá nuevamente.'),
          );
        },
      });
    });
  }
}
