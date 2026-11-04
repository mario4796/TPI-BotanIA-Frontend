import { HttpErrorResponse } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { DestroyRef, computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, interval } from 'rxjs';
import { LocationContextStore } from '../../locations/services/location-context.store';
import { WeatherResponse } from '../models/weather.model';
import { WeatherService } from './weather.service';

@Injectable({ providedIn: 'root' })
export class WeatherStore {
  private static readonly autoRefreshMilliseconds = 15 * 60 * 1000;
  private static readonly visibilityRefreshMilliseconds = 10 * 60 * 1000;

  private readonly weatherService = inject(WeatherService);
  private readonly locationContext = inject(LocationContextStore);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly weatherState = signal<WeatherResponse | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly staleState = signal(false);
  private lastSuccessfulLoadAt: number | null = null;
  private autoRefreshStarted = false;
  private requestVersion = 0;
  private loadingLocationId: string | null = null;

  constructor() {
    effect(() => {
      const locationId = this.locationContext.activeLocationId();
      untracked(() => {
        this.requestVersion++;
        this.weatherState.set(null);
        this.lastSuccessfulLoadAt = null;
        this.loadingState.set(false);
        this.loadingLocationId = null;
        if (locationId) this.load(true, locationId);
      });
    });
  }

  readonly weather = this.weatherState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly stale = this.staleState.asReadonly();
  readonly hasData = computed(() => this.weatherState() !== null);

  startAutoRefresh(): void {
    if (this.autoRefreshStarted) {
      return;
    }

    this.autoRefreshStarted = true;

    interval(WeatherStore.autoRefreshMilliseconds)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.document.visibilityState === 'visible') {
          this.load(true);
        }
      });

    fromEvent(this.document, 'visibilitychange')
      .pipe(
        filter(() => this.document.visibilityState === 'visible'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        if (this.shouldRefreshAfterVisibilityChange()) {
          this.load(true);
        }
      });
  }

  load(force = false, locationId = this.locationContext.activeLocationId()): void {
    if (!locationId) return;
    if (this.loadingState() && this.loadingLocationId === locationId) {
      return;
    }
    if (!force && this.weatherState()) {
      return;
    }

    const requestVersion = ++this.requestVersion;
    this.loadingState.set(true);
    this.loadingLocationId = locationId;
    this.errorState.set(null);

    this.weatherService.getByLocationId(locationId).subscribe({
      next: (weather) => {
        if (requestVersion !== this.requestVersion) return;
        this.weatherState.set(weather);
        this.lastSuccessfulLoadAt = Date.now();
        this.staleState.set(false);
        this.loadingState.set(false);
        this.loadingLocationId = null;
      },
      error: (error: HttpErrorResponse) => {
        if (requestVersion !== this.requestVersion) return;
        this.errorState.set(this.errorMessage(error));
        this.staleState.set(this.weatherState() !== null);
        this.loadingState.set(false);
        this.loadingLocationId = null;
      },
    });
  }

  refresh(): void {
    this.load(true);
  }

  retry(): void {
    this.refresh();
  }

  private shouldRefreshAfterVisibilityChange(): boolean {
    if (this.lastSuccessfulLoadAt === null) {
      return true;
    }

    return Date.now() - this.lastSuccessfulLoadAt >= WeatherStore.visibilityRefreshMilliseconds;
  }

  private errorMessage(error: HttpErrorResponse): string {
    if (error.status === 0) {
      return 'No pudimos conectarnos con el backend. Revisá que la API esté iniciada en el puerto 5106.';
    }

    if (error.status === 404) {
      return 'La ubicación configurada para el clima no existe en la base de datos.';
    }

    if (error.status === 422) {
      return 'La ubicación configurada no tiene latitud y longitud completas.';
    }

    if (error.status === 503) {
      const detail = this.problemDetail(error);
      return detail
        ? `OpenWeather no está disponible: ${detail}`
        : 'OpenWeather no está disponible en este momento.';
    }

    return 'No pudimos actualizar el clima. Intentá nuevamente en unos minutos.';
  }

  private problemDetail(error: HttpErrorResponse): string | null {
    if (typeof error.error !== 'object' || error.error === null || !('detail' in error.error)) {
      return null;
    }

    return typeof error.error.detail === 'string' ? error.error.detail : null;
  }
}
