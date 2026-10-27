import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, timer } from 'rxjs';
import { AuthStore } from '../auth/services/auth.store';
import { WeatherStore } from '../climate/services/weather.store';
import { PlantService } from '../plants/services/plant.service';
import { PlantCatalogItem } from '../plants/models/plant.model';

interface PlantCard {
  name: string;
  kind: string;
  status: string;
  statusClass: 'healthy' | 'attention' | 'critical';
  nextWatering: string;
  image: string;
  imageAlt: string;
}

interface AlertItem {
  title: string;
  description: string;
  label: string;
  severity: 'critical' | 'warning';
  icon: string;
}

interface RainSummary {
  value: string;
  detail: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  readonly weatherStore = inject(WeatherStore);
  private readonly authStore = inject(AuthStore);
  private readonly plantService = inject(PlantService);
  private readonly clock = toSignal(timer(0, 60_000).pipe(map(() => new Date())), {
    initialValue: new Date(),
  });

  readonly livePlants = signal<PlantCatalogItem[]>([]);
  readonly plantsLoading = signal(true);
  readonly devicesCount = signal(0);
  readonly devicesConnected = signal(0);

  readonly userFirstName = computed(() => {
    const displayName = this.authStore.currentUser()?.displayName?.trim();
    return displayName ? displayName.split(/\s+/)[0] : '';
  });

  readonly greeting = computed(() => {
    const hour = this.clock().getHours();

    if (hour < 12) return 'Buen día';
    if (hour < 20) return 'Buenas tardes';
    return 'Buenas noches';
  });

  readonly plantsCount = computed(() => this.livePlants().length);
  readonly plantsHealthy = computed(() => this.livePlants().filter(p => p.status === 'Saludable').length);
  readonly plantsPendingCare = computed(() => this.livePlants().filter(p => p.status !== 'Saludable').length);
  readonly plantsNeedWatering = computed(() => this.livePlants().filter(p => p.nextWatering === 'Hoy').length);

  readonly rainSummary = computed<RainSummary>(() => {
    const weather = this.weatherStore.weather();

    if (!weather) {
      if (this.weatherStore.loading()) {
        return { value: 'Consultando…', detail: 'Actualizando el pronóstico' };
      }

      if (this.weatherStore.error()) {
        return { value: 'No disponible', detail: 'Revisá el clima para reintentar' };
      }

      return { value: 'Sin datos', detail: 'Pronóstico todavía no consultado' };
    }

    const currentHasRain =
      (weather.current.rainLastHourMm ?? 0) > 0 ||
      this.isPrecipitation(weather.current.conditionCode);

    if (currentHasRain) {
      return {
        value: 'Ahora',
        detail: this.capitalize(weather.current.description || 'Hay precipitaciones'),
      };
    }

    const nextRainPeriod = weather.hourlyForecast.find(
      (period) =>
        (period.rainVolumeMm ?? 0) > 0 ||
        this.isPrecipitation(period.conditionCode) ||
        period.rainProbabilityPercent >= 40,
    );

    if (nextRainPeriod) {
      return {
        value: this.formatForecastTime(nextRainPeriod.forecastAt),
        detail: `${nextRainPeriod.rainProbabilityPercent}% de probabilidad`,
      };
    }

    const nextRainDay = weather.dailyForecast.find(
      (day) => this.isPrecipitation(day.conditionCode) || day.rainProbabilityPercent >= 40,
    );

    if (nextRainDay) {
      return {
        value: this.formatForecastDay(nextRainDay.date),
        detail: `${nextRainDay.rainProbabilityPercent}% de probabilidad`,
      };
    }

    return {
      value: 'Sin lluvias',
      detail: 'No se prevén precipitaciones en los próximos días',
    };
  });

  readonly alerts: AlertItem[] = [
    {
      title: 'Sansevieria · Humedad crítica (12%)',
      description: 'Sustrato seco en Maceta Living. Riego inmediato sugerido.',
      label: 'Urgente',
      severity: 'critical',
      icon: 'water_drop',
    },
    {
      title: 'Temperatura elevada en balcón (31°C)',
      description: 'Fuerte radiación directa sobre Poto. Mover a semisombra.',
      label: 'Atención',
      severity: 'warning',
      icon: 'device_thermostat',
    },
  ];

  readonly plantsByPriority = computed(() => {
    return [...this.livePlants()]
      .map(plant => ({
        plant,
        score: this.calculateCriticalScore(plant)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(item => item.plant);
  });

  // 2. Método corregido que parsea el string de `nextWatering`
  private calculateCriticalScore(plant: PlantCatalogItem): number {
    // Puntaje por estado de salud
    const healthMap: Record<string, number> = {
      'crítica': 100,
      'critica': 100,
      'empeorando': 75,
      'atender': 50,
      'saludable': 10,
      'sin diagnóstico': 0
    };
    const statusLower = plant.status?.toLowerCase() || '';
    const healthScore = healthMap[statusLower] ?? 10;

    // Puntaje por urgencia de riego basado en el string
    let wateringScore = 0;
    const nw = plant.nextWatering?.toLowerCase() || '';

    if (nw.includes('inmediato') || nw.includes('vencido') || nw.includes('crítico')) {
      wateringScore = 100;
    } 
    else if (nw.includes('hoy')) {
      wateringScore = 50;
    } 
    else if (nw.includes('mañana') || nw.includes('1 día') || nw.includes('1 dia')) {
      wateringScore = 20;
    } 
    else if (nw.includes('hs') || nw.includes('hora')) {
      // Extrae el número del texto, ej: de "En 4 hs" saca el 4
      const match = nw.match(/\d+/);
      if (match) {
        const hours = parseInt(match[0], 10);
        if (hours <= 3) wateringScore = 80;
        else if (hours <= 12) wateringScore = 50;
        else if (hours <= 24) wateringScore = 20;
      }
    }

    return healthScore + wateringScore;
  }

  ngOnInit(): void {
    this.weatherStore.startAutoRefresh();
    this.weatherStore.load();
    this.loadPlants();
  }

  private loadPlants(): void {
    this.plantsLoading.set(true);
    this.plantService.getPlants().pipe(
      catchError(() => of([]))
    ).subscribe(plants => {
      this.livePlants.set(plants);
      this.plantsLoading.set(false);
    });
  }

  private isPrecipitation(conditionCode: number): boolean {
    return conditionCode >= 200 && conditionCode < 700;
  }

  private formatForecastTime(value: string): string {
    const forecast = new Date(value);
    const today = new Date();
    const isToday = forecast.toDateString() === today.toDateString();
    const time = new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(forecast);

    return isToday ? `Hoy ${time}` : this.formatDate(forecast);
  }

  private formatForecastDay(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    return this.formatDate(new Date(year, month - 1, day));
  }

  private formatDate(value: Date): string {
    const label = new Intl.DateTimeFormat('es-AR', { weekday: 'long' }).format(value);
    return this.capitalize(label);
  }

  private capitalize(value: string): string {
    return value.charAt(0).toLocaleUpperCase('es-AR') + value.slice(1);
  }

  getStatusClass(status: string): string {
    const s = status?.toLowerCase() || '';
    if (s.includes('crítica') || s.includes('critica')) return 'critical';
    if (s.includes('empeorando') || s.includes('atender')) return 'attention';
    if (s.includes('saludable')) return 'healthy';
    return 'neutral'; // Clase por defecto para 'Sin diagnóstico' u otros
  }
}
