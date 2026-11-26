import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { apiErrorMessage } from '../../core/http/api-error';
import { AdminApiService, ApiUsageSummary } from './admin-api.service';

@Component({
  selector: 'app-admin-api-usage',
  imports: [CommonModule],
  templateUrl: './admin-api-usage.html',
  styleUrl: './admin-api-usage.css',
})
export class AdminApiUsage implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  readonly usage = signal<ApiUsageSummary[]>([]);
  readonly search = signal('');
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly totalRequests = computed(() =>
    this.usage().reduce((total, item) => total + item.usadas, 0),
  );
  readonly filteredUsage = computed(() => {
    const query = this.search().trim().toLocaleLowerCase('es-AR');
    return query
      ? this.usage().filter((item) => item.api.toLocaleLowerCase('es-AR').includes(query))
      : this.usage();
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.adminApi.getApiUsage().subscribe({
      next: (usage) => {
        this.usage.set(usage);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar los consumos de las APIs.', error);
        this.error.set(apiErrorMessage(error, 'No pudimos cargar los consumos. Probá de nuevo.'));
        this.loading.set(false);
      },
    });
  }

  updateSearch(value: string): void {
    this.search.set(value);
  }

  usagePercent(item: ApiUsageSummary): number {
    return item.limite > 0 ? Math.min(100, Math.round((item.usadas / item.limite) * 100)) : 0;
  }
}
