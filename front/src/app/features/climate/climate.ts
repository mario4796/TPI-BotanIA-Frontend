import { Component, computed, inject, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map, timer } from 'rxjs';
import { WeatherStore } from '../../core/services/weather/weather.store';

interface SeasonalCareCard {
  month: number;
  season: 'autumn' | 'winter' | 'spring' | 'summer';
  seasonLabel: string;
  icon: string;
  title: string;
  detail: string;
}

const seasonalCareCards: readonly SeasonalCareCard[] = [
  {
    month: 3,
    season: 'autumn',
    seasonLabel: 'el otoño',
    icon: 'filter_vintage',
    title: 'Prepará tus plantas para el otoño',
    detail:
      'Revisá cuánta luz recibe cada planta, comprobá el drenaje y empezá a resguardar las especies sensibles al frío. Ajustá el riego según la humedad real del sustrato.',
  },
  {
    month: 6,
    season: 'winter',
    seasonLabel: 'el invierno',
    icon: 'ac_unit',
    title: 'Prepará tus plantas para el invierno',
    detail:
      'Alejá las especies sensibles de corrientes frías y vidrios helados, aprovechá la mejor luz disponible y comprobá el sustrato antes de regar.',
  },
  {
    month: 9,
    season: 'spring',
    seasonLabel: 'la primavera',
    icon: 'local_florist',
    title: 'Prepará tus plantas para la primavera',
    detail:
      'Revisá raíces y posibles plagas, evaluá si alguna planta necesita trasplante y adaptá gradualmente al exterior las especies sensibles cuando haya pasado el riesgo de heladas.',
  },
  {
    month: 12,
    season: 'summer',
    seasonLabel: 'el verano',
    icon: 'sunny',
    title: 'Prepará tus plantas para el verano',
    detail:
      'Protegé las especies sensibles del sol intenso del mediodía, revisá el sustrato con mayor frecuencia y, si necesitan agua, preferí las horas más frescas.',
  },
];

@Component({
  selector: 'app-climate',
  imports: [RouterLink],
  templateUrl: './climate.html',
  styleUrls: [
    './climate.css',
    './climate-hero.css',
    './climate-metrics.css',
    './climate-forecast.css',
    './climate-plants.css',
  ],
})
export class Climate implements OnInit {
  readonly weatherStore = inject(WeatherStore);
  private readonly clock = toSignal(timer(0, 60_000).pipe(map(() => new Date())), {
    initialValue: new Date(),
  });

  readonly current = computed(() => this.weatherStore.weather()?.current ?? null);
  readonly location = computed(() => this.weatherStore.weather()?.location ?? null);
  readonly today = computed(() => this.weatherStore.weather()?.dailyForecast[0] ?? null);
  readonly rainProbability = computed(
    () => this.weatherStore.weather()?.hourlyForecast[0]?.rainProbabilityPercent ?? 0,
  );
  readonly hourly = computed(() =>
    (this.weatherStore.weather()?.hourlyForecast ?? []).slice(0, 8).map((period) => ({
      forecastAt: period.forecastAt,
      time: this.formatTime(period.forecastAt),
      temp: Math.round(period.temperatureCelsius),
      icon: this.weatherIcon(period.conditionCode, period.icon),
      pop: period.rainProbabilityPercent,
      description: period.description,
    })),
  );
  readonly daily = computed(() =>
    (this.weatherStore.weather()?.dailyForecast ?? []).map((day, index) => ({
      date: day.date,
      day: index === 0 ? 'Hoy' : this.formatDay(day.date),
      icon: this.weatherIcon(day.conditionCode, day.icon),
      min: Math.round(day.minimumTemperatureCelsius),
      max: Math.round(day.maximumTemperatureCelsius),
      pop: day.rainProbabilityPercent,
      description: day.description,
    })),
  );
  readonly updatedAt = computed(() => {
    const value = this.weatherStore.weather()?.updatedAt;
    return value ? this.formatDateTime(value) : '';
  });
  readonly observedAt = computed(() => {
    const value = this.current()?.observedAt;
    return value ? this.formatDateTime(value) : '';
  });
  readonly locationLabel = computed(() => {
    const location = this.location();
    if (!location) return 'Ubicación no disponible';

    return [location.city ?? location.name, location.province].filter(Boolean).join(', ');
  });
  readonly seasonalCare = computed(() => {
    const timeZone = this.location()?.timeZone ?? 'America/Argentina/Buenos_Aires';
    const date = this.datePartsInTimeZone(this.clock(), timeZone);

    if (date.day < 11 || date.day >= 21) {
      return null;
    }

    return seasonalCareCards.find((card) => card.month === date.month) ?? null;
  });

  readonly plantImpacts = [
    {
      name: 'Albahaca',
      place: 'Balcón',
      status: 'Atención',
      tone: 'warning',
      icon: 'eco',
      action: 'Mover bajo techo para evitar exceso de agua.',
    },
    {
      name: 'Monstera',
      place: 'Living',
      status: 'Sin cambios',
      tone: 'ok',
      icon: 'psychiatry',
      action: 'El clima exterior no requiere ajustes.',
    },
    {
      name: 'Suculenta',
      place: 'Galería',
      status: 'Atención',
      tone: 'warning',
      icon: 'potted_plant',
      action: 'Comprobar que la maceta drene correctamente.',
    },
  ];

  ngOnInit(): void {
    this.weatherStore.startAutoRefresh();
    this.weatherStore.load();
  }

  humidityLabel(value: number): string {
    if (value < 40) return 'Ambiente seco';
    if (value > 75) return 'Humedad alta';
    return 'Nivel confortable';
  }

  windLabel(value: number): string {
    if (value < 12) return 'Brisa suave';
    if (value < 29) return 'Brisa moderada';
    return 'Viento fuerte';
  }

  windDirection(degrees: number | null): string {
    if (degrees === null) return '—';

    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    return directions[Math.round(degrees / 45) % directions.length];
  }

  windRotation(degrees: number | null): string {
    return `rotate(${(degrees ?? 0) + 180}deg)`;
  }

  pressurePosition(value: number): number {
    return Math.min(100, Math.max(0, ((value - 980) / 60) * 100));
  }

  pressureLabel(value: number): string {
    if (value < 1000) return 'Presión baja';
    if (value > 1025) return 'Presión alta';
    return 'Rango habitual';
  }

  conditionLabel(description: string): string {
    if (!description) return 'Estado no disponible';
    return description.charAt(0).toLocaleUpperCase('es-AR') + description.slice(1);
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

  plantImage(name: string): string {
    const images: Record<string, string> = {
      Albahaca: '/plants/plant-albahaca.jpg',
      Monstera: '/plants/plant-monstera.jpg',
      Suculenta: '/plants/plant-suculenta.jpg',
    };
    return images[name] ?? '/plants/plant-suculenta.jpg';
  }

  private formatTime(value: string): string {
    return new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(value));
  }

  private formatDay(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('es-AR', { weekday: 'long' }).format(
      new Date(year, month - 1, day),
    );
  }

  private formatDateTime(value: string): string {
    return new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  private datePartsInTimeZone(value: Date, timeZone: string): { month: number; day: number } {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        month: 'numeric',
        day: 'numeric',
      }).formatToParts(value);
      const month = Number(parts.find((part) => part.type === 'month')?.value);
      const day = Number(parts.find((part) => part.type === 'day')?.value);

      if (Number.isFinite(month) && Number.isFinite(day)) {
        return { month, day };
      }
    } catch {
      // Si la zona configurada es inválida, usamos la fecha local del navegador.
    }

    return { month: value.getMonth() + 1, day: value.getDate() };
  }
}
