import { Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, timer } from 'rxjs';
import { AuthStore } from '../auth/services/auth.store';
import { WeatherStore } from '../climate/services/weather.store';
import { PlantService } from '../plants/services/plant.service';
import { PlantCatalogItem, PlantHealthStatus } from '../plants/models/plant.model';
import { PlantSummaryDto } from '../plants/models/plant.dto';

interface PlantCard {
  id: string;
  name: string;
  speciesCategory: string;
  location: string;
  status: PlantHealthStatus;
  statusClass: 'healthy' | 'attention' | 'critical' | 'unknown';
  nextWatering: string;
  urgentWatering: boolean;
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly authStore = inject(AuthStore);
  private readonly plantService = inject(PlantService);
  private readonly clock = toSignal(timer(0, 60_000).pipe(map(() => new Date())), {
    initialValue: new Date(),
  });

  readonly livePlants = signal<PlantCatalogItem[]>([]);
  readonly livePlantSummaries = signal<PlantSummaryDto[]>([]);
  readonly plantsLoading = signal(true);
  readonly plantsLoadError = signal(false);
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
  readonly plantsNeedWatering = computed(() => this.livePlants().filter(p => this.isUrgentWatering(p.nextWatering)).length);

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

<<<<<<< HEAD
  readonly plantsByPriority = computed<PlantCard[]>(() => {
    const summariesById = new Map(this.livePlantSummaries().map((summary) => [summary.id, summary]));

    return this.livePlants()
      .map((plant) => this.toPlantCard(plant, summariesById.get(plant.id)))
      .sort((first, second) => {
        const priorityDifference = this.plantPriority(first) - this.plantPriority(second);
        if (priorityDifference !== 0) return priorityDifference;

        const urgencyDifference = Number(second.urgentWatering) - Number(first.urgentWatering);
        if (urgencyDifference !== 0) return urgencyDifference;

        return this.wateringHours(first.nextWatering) - this.wateringHours(second.nextWatering);
      })
      .slice(0, 3);
  });

=======
>>>>>>> ea049bf494c9399a6f121783213e68510f56d62a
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
    timer(0, 60_000)
      .pipe(
        switchMap(() =>
          this.plantService.getPlants().pipe(
            switchMap((plants) => {
              if (plants.length === 0) {
                return of({ plants, summaries: [] as PlantSummaryDto[] });
              }

              return this.plantService.getPlantSummaries().pipe(
                map((summaries) => ({ plants, summaries })),
              );
            }),
            catchError((error: unknown) => {
              console.error('No se pudieron cargar las plantas del dashboard.', error);
              this.plantsLoadError.set(true);
              this.plantsLoading.set(false);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => {
        if (!result) return;

        this.livePlants.set(result.plants);
        this.livePlantSummaries.set(result.summaries);
        this.plantsLoadError.set(false);
        this.plantsLoading.set(false);
      });
  }

  private toPlantCard(plant: PlantCatalogItem, summary?: PlantSummaryDto): PlantCard {
    const statusClass = this.statusClass(plant.status);

    return {
      id: plant.id,
      name: summary?.name || plant.name,
      speciesCategory: summary?.speciesCategory || plant.category,
      location: summary?.locationName || plant.location || 'Ubicación sin definir',
      status: plant.status,
      statusClass,
      nextWatering: plant.nextWatering,
      urgentWatering: this.isUrgentWatering(plant.nextWatering),
      image: plant.image,
      imageAlt: plant.alt,
    };
  }

  private statusClass(status: PlantHealthStatus): PlantCard['statusClass'] {
    if (status === 'Crítico') return 'critical';
    if (status === 'Atender' || status === 'Empeorando') return 'attention';
    if (status === 'Saludable' || status === 'Recuperándose' || status === 'Estable') return 'healthy';
    return 'unknown';
  }

  private plantPriority(plant: PlantCard): number {
    if (plant.statusClass === 'critical') return 0;
    if (plant.urgentWatering) return 1;
    if (plant.statusClass === 'attention') return 2;
    return 3;
  }

  private isUrgentWatering(nextWatering: string): boolean {
    return /^(?:riego inmediato|ahora|hoy|vencido)|^en \d+\s*hs?\b/i.test(nextWatering.trim());
  }

  private wateringHours(nextWatering: string): number {
    const overdue = nextWatering.match(/^vencido hace (\d+)\s*d[ií]as?/i);
    if (overdue) return -1000 - Number(overdue[1]);
    if (/^(?:riego inmediato|ahora)\b/i.test(nextWatering)) return -100;
    if (/^vencido\b/i.test(nextWatering)) return -99;

    const hours = nextWatering.match(/^en (\d+)\s*hs?\b/i);
    if (hours) return Number(hours[1]);

    return Number.POSITIVE_INFINITY;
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
