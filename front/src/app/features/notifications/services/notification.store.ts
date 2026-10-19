import { Injectable, computed, signal } from '@angular/core';
import { AppNotification } from '../models/notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationStore {
  private readonly items = signal<AppNotification[]>([]);
  private readonly panelOpenState = signal(false);

  readonly notifications = this.items.asReadonly();
  readonly panelOpen = this.panelOpenState.asReadonly();
  readonly unreadCount = computed(() => this.items().filter((item) => !item.read).length);

  toggle(): void {
    this.panelOpenState.update((open) => !open);
  }

  close(): void {
    this.panelOpenState.set(false);
  }

  add(notification: AppNotification): void {
    this.items.update((current) => [notification, ...current]);
  }

  markAsRead(id: string): void {
    this.items.update((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    );
  }

  markAllRead(): void {
    this.items.update((current) => current.map((item) => ({ ...item, read: true })));
  }
}