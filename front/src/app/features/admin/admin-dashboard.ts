import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminApiService, AdminUsersResponse, ApiUsageSummary } from './admin-api.service';

@Component({
  selector: 'app-admin-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  readonly users = signal<AdminUsersResponse | null>(null);
  readonly apiUsage = signal<ApiUsageSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly requestsUsed = computed(() => this.apiUsage().reduce((sum, item) => sum + item.usadas, 0));
  readonly latestUsers = computed(() => this.users()?.users.slice(0, 5) ?? []);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      users: this.adminApi.getUsers(),
      apiUsage: this.adminApi.getApiUsage(),
    }).subscribe({
      next: (result) => {
        this.users.set(result.users);
        this.apiUsage.set(result.apiUsage);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudo cargar el panel de administración.', error);
        this.error.set('No pudimos cargar el resumen. Probá de nuevo.');
        this.loading.set(false);
      },
    });
  }

  usagePercent(item: ApiUsageSummary): number {
    return item.limite > 0 ? Math.min(100, Math.round((item.usadas / item.limite) * 100)) : 0;
  }
}
