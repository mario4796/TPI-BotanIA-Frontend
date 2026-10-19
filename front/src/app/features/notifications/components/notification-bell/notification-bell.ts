import { Component, ElementRef, HostListener, computed, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { NotificationStore } from '../../services/notification.store';

@Component({
  selector: 'app-notification-bell',
  imports: [RouterLink],
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.css',
})
export class NotificationBell {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly router = inject(Router);
  private readonly bellButton = viewChild<ElementRef<HTMLButtonElement>>('bellButton');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  readonly store = inject(NotificationStore);
  readonly bellLabel = computed(() => {
    const count = this.store.unreadCount();
    if (count === 0) return 'Notificaciones';
    return count === 1 ? 'Notificaciones, 1 nueva' : `Notificaciones, ${count} nuevas`;
  });
  readonly unreadLabel = computed(() => {
    const count = this.store.unreadCount();
    return count === 1 ? '1 nueva' : `${count} nuevas`;
  });

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.store.close());
  }

  toggle(event: MouseEvent): void {
    event.stopPropagation();
    this.store.toggle();
    if (this.store.panelOpen()) {
      queueMicrotask(() => this.panel()?.nativeElement.focus());
    }
  }

  markAllRead(): void {
    this.store.markAllRead();
  }

  readAndClose(id: string): void {
    this.store.markAsRead(id);
    this.store.close();
  }

  whenLabel(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return '';

    const diffMinutes = Math.round((Date.now() - date.getTime()) / 60000);
    if (diffMinutes < 1) return 'Ahora';
    if (diffMinutes < 60) return `Hace ${diffMinutes} min`;

    const diffHours = Math.round(diffMinutes / 60);
    if (diffHours < 24 && this.isSameDay(date, new Date())) {
      return diffHours === 1 ? 'Hace 1 hora' : `Hace ${diffHours} horas`;
    }

    const time = new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);

    if (this.isSameDay(date, new Date())) return `Hoy ${time}`;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (this.isSameDay(date, yesterday)) return `Ayer ${time}`;

    return new Intl.DateTimeFormat('es-AR', {
      day: 'numeric',
      month: 'short',
    }).format(date);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.store.panelOpen()) return;
    this.store.close();
    this.bellButton()?.nativeElement.focus();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.store.panelOpen()) return;
    const target = event.target;
    if (target instanceof Node && this.elementRef.nativeElement.contains(target)) return;
    this.store.close();
  }

  private isSameDay(left: Date, right: Date): boolean {
    return (
      left.getFullYear() === right.getFullYear() &&
      left.getMonth() === right.getMonth() &&
      left.getDate() === right.getDate()
    );
  }
}
