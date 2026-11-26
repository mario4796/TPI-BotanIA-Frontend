import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, timer } from 'rxjs';
import { PlantClimateImpact } from './models/weather.model';
import { WeatherService } from './services/weather.service';
import { WeatherStore } from './services/weather.store';
import { toPlantImageUrl } from '../plants/mappers/plant.mapper';
import { PlantCatalogApiService } from '../plants/services/plant-catalog-api.service';

interface SeasonalCareCard {
  month: number;
  season: 'autumn' | 'winter' | 'spring' | 'summer';
  seasonLabel: string;
  icon: string;
  title: string;
  detail: string;
}

interface WeatherAdvice {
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
  private readonly weatherService = inject(WeatherService);
  private readonly plantCatalog = inject(PlantCatalogApiService);
  private readonly plantPhotos = signal<Record<string, string>>({});
  private plantImpactRequest = 0;
  private lastPlantImpactVersion = '';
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
  readonly locationLabel = computed(() => {
    const location = this.location();
    if (!location) return 'Ubicación no disponible';

    return [location.city ?? location.name, location.province].filter(Boolean).join(', ');
  });
  readonly plantImpacts = signal<PlantClimateImpact[]>([]);
  readonly plantImpactsLoading = signal(false);
  readonly plantImpactsError = signal(false);
  readonly topPlantImpacts = computed(() => this.plantImpacts().slice(0, 3));
  readonly weatherAdvice = computed<WeatherAdvice>(() => {
    const weather = this.weatherStore.weather();
    const current = weather?.current;

    if (!current) {
      return {
        icon: 'eco',
        title: 'Mantené los cuidados habituales',
        detail: 'Revisá el sustrato antes de regar y observá cómo responden tus plantas.',
      };
    }

    const upcoming = weather.hourlyForecast.slice(0, 8);
    const conditionCodes = [
      current.conditionCode,
      ...upcoming.map((period) => period.conditionCode),
    ];
    const maximumRainProbability = Math.max(
      0,
      ...upcoming.map((period) => period.rainProbabilityPercent),
    );
    const maximumWindSpeed = Math.max(
      current.windSpeedKmh,
      ...upcoming.map((period) => period.windSpeedKmh),
    );
    const forecastTemperatures = upcoming.map((period) => period.temperatureCelsius);
    const maximumTemperature = Math.max(current.temperatureCelsius, ...forecastTemperatures);
    const minimumTemperature = Math.min(current.temperatureCelsius, ...forecastTemperatures);
    const hasThunderstorm = conditionCodes.some((code) => code >= 200 && code < 300);
    const hasRain = conditionCodes.some((code) => code >= 300 && code < 600);

    if (hasThunderstorm) {
      return {
        icon: 'thunderstorm',
        title: 'Resguardá las plantas expuestas',
        detail:
          'Hay tormentas en las condiciones actuales o en el pronóstico próximo. Asegurá macetas y protegé las especies sensibles al viento y al exceso de agua.',
      };
    }

    if (maximumWindSpeed >= 35) {
      return {
        icon: 'air',
        title: 'Protegé las macetas del viento',
        detail:
          'Se esperan ráfagas o viento fuerte durante las próximas horas. Llevá a un lugar reparado las macetas livianas y las plantas de tallos frágiles.',
      };
    }

    if ((current.rainLastHourMm ?? 0) > 0 || hasRain || maximumRainProbability >= 70) {
      return {
        icon: 'water_drop',
        title: 'Posponé el riego exterior',
        detail:
          'La lluvia actual o prevista puede cubrir parte de las necesidades de hoy. Comprobá el sustrato después del evento antes de volver a regar.',
      };
    }

    if (maximumTemperature >= 30) {
      return {
        icon: 'sunny',
        title: 'Protegé las plantas del calor',
        detail:
          'Se esperan temperaturas altas. Evitá el sol intenso del mediodía y revisá el sustrato en las horas más frescas sin regar por rutina.',
      };
    }

    if (minimumTemperature <= 5) {
      return {
        icon: 'ac_unit',
        title: 'Resguardá las especies sensibles al frío',
        detail:
          'La temperatura puede bajar durante las próximas horas. Alejá las plantas sensibles de corrientes frías y evitá que las hojas toquen vidrios helados.',
      };
    }

    if (current.humidityPercent <= 35) {
      return {
        icon: 'humidity_low',
        title: 'Vigilá la sequedad del ambiente',
        detail:
          'La humedad ambiental es baja. Revisá primero el sustrato y agrupá las plantas que requieren más humedad, sin pulverizar por rutina.',
      };
    }

    if (current.humidityPercent >= 80) {
      return {
        icon: 'humidity_high',
        title: 'Evitá el exceso de humedad',
        detail:
          'La humedad ambiental es alta. Favorecé la ventilación y comprobá que la capa superior del sustrato se haya secado antes de regar.',
      };
    }

    if (maximumRainProbability >= 40) {
      return {
        icon: 'rainy',
        title: 'Revisá el pronóstico antes de regar',
        detail:
          'Hay posibilidad de lluvia durante las próximas horas. Si tus plantas están al exterior, esperá y comprobá el sustrato antes de agregar agua.',
      };
    }

    return {
      icon: 'eco',
      title: 'Mantené los cuidados habituales',
      detail:
        'No se detectan condiciones meteorológicas que requieran un cambio general. Revisá cada planta y regá solamente si su sustrato lo necesita.',
    };
  });
  readonly seasonalCare = computed(() => {
    const timeZone = this.location()?.timeZone ?? 'America/Argentina/Buenos_Aires';
    const date = this.datePartsInTimeZone(this.clock(), timeZone);

    if (date.day < 11 || date.day >= 21) {
      return null;
    }

    return seasonalCareCards.find((card) => card.month === date.month) ?? null;
  });

  constructor() {
    effect(() => {
      const weather = this.weatherStore.weather();
      if (!weather) return;
      const versionKey = `${weather.location.id}:${weather.updatedAt}`;
      if (versionKey === this.lastPlantImpactVersion) return;

      this.lastPlantImpactVersion = versionKey;
      untracked(() => this.loadPlantImpacts(weather.location.id));
    });
  }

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

  impactStatus(priority: PlantClimateImpact['priority']): string {
    if (priority === 'urgent') return 'Crítico';
    if (priority === 'attention') return 'Atención';
    return 'Sin cambios';
  }

  impactTone(priority: PlantClimateImpact['priority']): string {
    if (priority === 'urgent') return 'danger';
    if (priority === 'attention') return 'warning';
    return 'ok';
  }

  impactIcon(priority: PlantClimateImpact['priority']): string {
    if (priority === 'urgent') return 'error';
    if (priority === 'attention') return 'warning';
    return 'check_circle';
  }

  environmentLabel(environment: string | null): string {
    if (environment === 'outdoor') return 'Exterior';
    if (environment === 'covered') return 'Semicubierto';
    if (environment === 'indoor') return 'Interior';
    return 'Ambiente sin definir';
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

  weatherTone(
    conditionCode: number,
    providerIcon: string,
    windSpeedKmh: number,
  ): 'sunny' | 'cloudy' | 'windy' | 'rainy' | 'stormy' | 'snowy' | 'foggy' {
    if (conditionCode >= 200 && conditionCode < 300) return 'stormy';
    if (conditionCode >= 300 && conditionCode < 600) return 'rainy';
    if (conditionCode >= 600 && conditionCode < 700) return 'snowy';
    if (conditionCode >= 700 && conditionCode < 800) return 'foggy';
    if (windSpeedKmh >= 35) return 'windy';
    if (conditionCode === 800) return providerIcon.endsWith('n') ? 'cloudy' : 'sunny';
    return conditionCode < 803 ? 'cloudy' : 'cloudy';
  }

  plantPhotoUrl(storageKey: string | null, plantId?: string): string {
    return toPlantImageUrl((plantId && this.plantPhotos()[plantId]) || storageKey);
  }

  onPlantPhotoError(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (image.src.endsWith('/plants/potted-plant.png')) return;
    image.src = '/plants/potted-plant.png';
  }

  private loadPlantImpacts(locationId: string): void {
    const request = ++this.plantImpactRequest;
    this.plantImpactsLoading.set(true);
    this.plantImpactsError.set(false);
    this.plantPhotos.set({});
    forkJoin({
      impacts: this.weatherService.getPlantImpactsByLocationId(locationId),
      plants: this.plantCatalog.getPlants(locationId).pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ impacts, plants }) => {
        if (request !== this.plantImpactRequest) return;
        this.plantPhotos.set(
          Object.fromEntries(
            plants
              .filter((plant) => plant.image && plant.image !== '/plants/potted-plant.png')
              .map((plant) => [plant.id, plant.image]),
          ),
        );
        this.plantImpacts.set(impacts);
        this.plantImpactsLoading.set(false);
      },
      error: () => {
        if (request !== this.plantImpactRequest) return;
        this.plantImpactsError.set(true);
        this.plantImpactsLoading.set(false);
      },
    });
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
