import { Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WeatherStore } from '../../../core/services/weather/weather.store';

@Component({
  selector: 'app-weather-widget',
  imports: [RouterLink],
  templateUrl: './weather-widget.html',
  styleUrl: './weather-widget.css',
})
export class WeatherWidget implements OnInit {
  readonly weatherStore = inject(WeatherStore);
  readonly weather = computed(() => this.weatherStore.weather());
  readonly ariaLabel = computed(() => {
    const data = this.weather();
    if (!data) return 'Abrir clima y cuidados';

    const staleNotice = this.weatherStore.stale() ? '. Datos desactualizados' : '';
    return `Clima en ${data.location.city ?? data.location.name}: ${data.current.description}, ${Math.round(data.current.temperatureCelsius)} grados, humedad ${data.current.humidityPercent} por ciento y viento de ${data.current.windSpeedKmh.toFixed(1)} kilómetros por hora${staleNotice}`;
  });

  ngOnInit(): void {
    this.weatherStore.startAutoRefresh();
    this.weatherStore.load();
  }

  weatherIcon(conditionCode: number, providerIcon: string): string {
    if (conditionCode >= 200 && conditionCode < 300) return 'thunderstorm';
    if (conditionCode >= 300 && conditionCode < 600) return 'rainy';
    if (conditionCode >= 600 && conditionCode < 700) return 'weather_snowy';
    if (conditionCode >= 700 && conditionCode < 800) return 'foggy';
    if (conditionCode === 800) return providerIcon.endsWith('n') ? 'bedtime' : 'sunny';
    if (conditionCode < 803) return 'partly_cloudy_day';
    return 'cloud';
  }
}
