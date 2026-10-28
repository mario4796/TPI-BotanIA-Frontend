import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, timer } from 'rxjs';
import { AuthStore } from '../auth/services/auth.store';
import { WeatherStore } from '../climate/services/weather.store';
import { PlantService } from '../plants/services/plant.service';
import { PlantCatalogItem } from '../plants/models/plant.model';
import { DeviceStore } from '../devices/services/device.store';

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
  readonly deviceStore = inject(DeviceStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly clock = toSignal(timer(0, 60_000).pipe(map(() => new Date())), {
    initialValue: new Date(),
  });

  readonly livePlants = signal<PlantCatalogItem[]>([]);
  readonly plantsLoading = signal(true);
  readonly devicesCount = computed(() => this.deviceStore.views().length);
  readonly devicesConnected = computed(
    () => this.deviceStore.views().filter((device) => device.status === 'online').length,
  );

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
  readonly plantsHealthy = computed(
    () => this.livePlants().filter((p) => p.status === 'Saludable').length,
  );
  readonly plantsPendingCare = computed(
    () => this.livePlants().filter((p) => p.status !== 'Saludable').length,
  );
  readonly plantsNeedWatering = computed(
    () => this.livePlants().filter((p) => p.nextWatering === 'Hoy').length,
  );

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

  readonly plants: PlantCard[] = [
    {
      name: 'Philodendron',
      kind: 'Planta · Maceta',
      status: 'Saludable',
      statusClass: 'healthy',
      nextWatering: 'En ~18 horas',
      image: '/plants/philodendron.webp',
      imageAlt: 'Philodendron verde en una maceta clara',
    },
    {
      name: 'Poto',
      kind: 'Planta · Maceta',
      status: 'Atender',
      statusClass: 'attention',
      nextWatering: 'En ~4 horas',
      image: '/plants/poto.webp',
      imageAlt: 'Poto de hojas verdes y variegadas en una maceta clara',
    },
    {
      name: 'Sansevieria',
      kind: 'Planta · Maceta',
      status: 'Crítica',
      statusClass: 'critical',
      nextWatering: 'Riego inmediato',
      image: '/plants/Lengua%20de%20suegra.jpg',
      imageAlt: 'Sansevieria o lengua de suegra en maceta',
    },
  ];

  readonly plantsByPriority = computed(() => {
    const priority: Record<PlantCard['statusClass'], number> = {
      critical: 0,
      attention: 1,
      healthy: 2,
    };

    return [...this.plants].sort(
      (first, second) => priority[first.statusClass] - priority[second.statusClass],
    );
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

  ngOnInit(): void {
    this.destroyRef.onDestroy(this.deviceStore.acquire());
    this.weatherStore.startAutoRefresh();
    this.weatherStore.load();
    this.loadPlants();
  }

  private loadPlants(): void {
    this.plantsLoading.set(true);
    this.plantService
      .getPlants()
      .pipe(catchError(() => of([])))
      .subscribe((plants) => {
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
}
