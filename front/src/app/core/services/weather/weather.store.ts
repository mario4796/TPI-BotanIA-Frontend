import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { WeatherResponse } from './weather.models';
import { WeatherService } from './weather.service';

@Injectable({ providedIn: 'root' })
export class WeatherStore {
  private readonly weatherService = inject(WeatherService);
  private readonly weatherState = signal<WeatherResponse | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly weather = this.weatherState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly hasData = computed(() => this.weatherState() !== null);

  load(force = false): void {
    if (this.loadingState() || (!force && this.weatherState())) {
      return;
    }

    this.loadingState.set(true);
    this.errorState.set(null);

    this.weatherService.getByLocationId(environment.weatherLocationId).subscribe({
      next: (weather) => {
        this.weatherState.set(weather);
        this.loadingState.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorState.set(this.errorMessage(error));
        this.loadingState.set(false);
      },
    });
  }

  retry(): void {
    this.load(true);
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
