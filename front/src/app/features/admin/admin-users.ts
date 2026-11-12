import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AuthStore } from '../auth/services/auth.store';
import { AdminApiService, AdminUser, AdminUsersResponse } from './admin-api.service';

@Component({
  selector: 'app-admin-users',
  imports: [CommonModule],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.css',
})
export class AdminUsers implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly authStore = inject(AuthStore);

  readonly response = signal<AdminUsersResponse | null>(null);
  readonly search = signal('');
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly selectedAction = signal<{ user: AdminUser; enabled: boolean } | null>(null);
  readonly currentUserId = computed(() => this.authStore.currentUser()?.id ?? '');
  readonly filteredUsers = computed(() => {
    const users = this.response()?.users ?? [];
    const query = this.search().trim().toLocaleLowerCase('es-AR');
    return query
      ? users.filter((user) =>
          `${user.displayName} ${user.email}`.toLocaleLowerCase('es-AR').includes(query),
        )
      : users;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.adminApi.getUsers().subscribe({
      next: (response) => {
        this.response.set(response);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar las cuentas de usuarios.', error);
        this.error.set('No pudimos cargar las cuentas. Probá de nuevo.');
        this.loading.set(false);
      },
    });
  }

  updateSearch(value: string): void {
    this.search.set(value);
  }

  requestStatusChange(user: AdminUser): void {
    if (user.id === this.currentUserId()) return;
    this.notice.set(null);
    this.error.set(null);
    this.selectedAction.set({ user, enabled: user.disabledAt !== null });
  }

  confirmStatusChange(): void {
    const action = this.selectedAction();
    if (!action || this.saving()) return;

    this.saving.set(true);
    this.error.set(null);
    this.adminApi.setUserEnabled(action.user.id, action.enabled).subscribe({
      next: () => {
        this.saving.set(false);
        this.selectedAction.set(null);
        this.notice.set(action.enabled ? 'La cuenta fue reactivada.' : 'La cuenta fue suspendida.');
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(this.getErrorMessage(error));
      },
    });
  }

  cancelStatusChange(): void {
    if (this.saving()) return;
    this.selectedAction.set(null);
  }

  isCurrentUser(user: AdminUser): boolean {
    return user.id === this.currentUserId();
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.title ?? error.error?.detail;
      if (typeof message === 'string') return message;
    }

    console.error('No se pudo cambiar el estado de la cuenta.', error);
    return 'No pudimos actualizar la cuenta. Probá de nuevo.';
  }
}
