import { Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DOCUMENT } from '@angular/common';
import { Carousel, CarouselModule } from '@openng/optimus-ui/carousel';
import { catchError, distinctUntilChanged, map, merge, of, Subject, switchMap, timer } from 'rxjs';
import { AuthStore } from '../auth/services/auth.store';
import { WeatherStore } from '../climate/services/weather.store';
import { PlantService } from '../plants/services/plant.service';
import { PlantCatalogItem, PlantHealthStatus } from '../plants/models/plant.model';
import { PlantSummaryDto } from '../plants/models/plant.dto';
import { ActiveOutbreak } from '../plants/models/outbreak.model';
import { OutbreakApiService } from '../plants/services/outbreak-api.service';
import { OutbreakAlertBanner } from '../plants/components/outbreak-alert-banner/outbreak-alert-banner';
import { DeviceStore } from '../devices/services/device.store';
import { LocationContextStore } from '../locations/services/location-context.store';
import { TravelModeBanner } from '../travel-mode/components/travel-mode-banner/travel-mode-banner';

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

interface GardenPriority {
  title: string;
  description: string;
  icon: string;
  action: string;
  route: string[];
  plantId?: string | null;
}

interface RainSummary {
  value: string;
  detail: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CarouselModule, OutbreakAlertBanner, TravelModeBanner],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css', './dashboard-garden.css'],
})
export class Dashboard implements OnInit {
  readonly weatherStore = inject(WeatherStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authStore = inject(AuthStore);
  private readonly plantService = inject(PlantService);
  private readonly outbreakApi = inject(OutbreakApiService, { optional: true });
  readonly deviceStore = inject(DeviceStore);
  readonly locationContext = inject(LocationContextStore);
  private readonly activeLocationId$ = toObservable(this.locationContext.activeLocationId);
  private readonly document = inject(DOCUMENT);
  readonly reducedMotion =
    this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  readonly carouselPaused = signal(this.reducedMotion);
  private readonly clock = toSignal(timer(0, 60_000).pipe(map(() => new Date())), {
    initialValue: new Date(),
  });

  readonly livePlants = signal<PlantCatalogItem[]>([]);
  readonly livePlantSummaries = signal<PlantSummaryDto[]>([]);
  readonly activeOutbreaks = signal<ActiveOutbreak[]>([]);
  readonly locationPlants = computed(() => {
    const locationId = this.locationContext.activeLocationId();
    return locationId ? this.livePlants().filter((plant) => plant.locationId === locationId) : [];
  });
  readonly locationDevices = computed(() =>
    this.deviceStore
      .views()
      .filter((device) => device.locationId === this.locationContext.activeLocationId()),
  );
  readonly locationWeather = computed(() => {
    const weather = this.weatherStore.weather();
    return weather?.location.id === this.locationContext.activeLocationId() ? weather : null;
  });
  readonly plantsLoading = signal(true);
  readonly plantsLoadError = signal(false);
  private readonly plantsReload = new Subject<void>();
  readonly devicesCount = computed(() => this.locationDevices().length);
  readonly devicesConnected = computed(
    () => this.locationDevices().filter((device) => device.status === 'online').length,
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

  readonly plantsCount = computed(() => this.locationPlants().length);
  readonly plantsHealthy = computed(
    () => this.locationPlants().filter((p) => p.status === 'Saludable').length,
  );
  readonly plantsPendingCare = computed(
    () => this.locationPlants().filter((p) => p.status !== 'Saludable').length,
  );
  readonly plantsNeedWatering = computed(
    () => this.locationPlants().filter((p) => this.isUrgentWatering(p.nextWatering)).length,
  );

  readonly rainSummary = computed<RainSummary>(() => {
    const weather = this.locationWeather();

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

  readonly plantsByPriority = computed<PlantCard[]>(() => {
    const summariesById = new Map(
      this.livePlantSummaries().map((summary) => [summary.id, summary]),
    );

    return [...this.locationPlants()]
      .map((plant, index) => ({ plant, index, score: this.calculateCriticalScore(plant) }))
      .sort((first, second) => second.score - first.score || first.index - second.index)
      .slice(0, 3)
      .map(({ plant }) => this.toPlantCard(plant, summariesById.get(plant.id)));
  });

  readonly gardenPriority = computed<GardenPriority>(() => {
    const devices = this.locationDevices();
    if ((this.deviceStore.loading() && !this.deviceStore.hasLoaded()) || this.plantsLoading())
      return {
        title: 'Un momento para tu jardín',
        description: 'Estamos consultando tus plantas y equipos.',
        icon: 'potted_plant',
        action: 'Ver mis plantas',
        route: ['/plantas'],
      };
    if (this.deviceStore.error() || this.plantsLoadError())
      return {
        title: 'Nos faltan algunos datos',
        description:
          'No pudimos actualizar toda la información. Revisá el estado antes de decidir los cuidados.',
        icon: 'info',
        action: 'Revisar dispositivos',
        route: ['/dispositivos'],
      };
    const affected = devices.find(
      (device) => device.status === 'online' && device.sensorIssues.length > 0,
    );
    if (affected)
      return {
        title: `Revisá los sensores de ${affected.name}`,
        description:
          'Hay mediciones que no están disponibles. Abrí el equipo para ver qué sensores necesitan revisión.',
        icon: 'sensors_off',
        action: 'Ver dispositivo',
        route: ['/dispositivos', affected.id],
        plantId: affected.plantId,
      };
    const offline = devices.find(
      (device) => device.status === 'offline' || device.status === 'fault',
    );
    if (offline)
      return {
        title: `${offline.name} necesita una revisión`,
        description:
          'El equipo no está conectado o informa una falla. Revisá su estado para recuperar el monitoreo.',
        icon: 'wifi_off',
        action: 'Revisar conexión',
        route: ['/dispositivos', offline.id],
        plantId: offline.plantId,
      };
    const weather = this.locationWeather();
    if (weather && !this.weatherStore.stale()) {
      const now = this.clock().getTime();
      const rainNow = this.isPrecipitation(weather.current.conditionCode);
      const rainSoon = weather.hourlyForecast.find((period) => {
        const at = new Date(period.forecastAt).getTime();
        return (
          at >= now &&
          at <= now + 24 * 60 * 60 * 1000 &&
          (this.isPrecipitation(period.conditionCode) || period.rainProbabilityPercent >= 40)
        );
      });
      if (rainNow || rainSoon)
        return {
          title: rainNow ? 'El clima también cuenta hoy' : 'Hay precipitaciones en el pronóstico',
          description: `${weather.location.name}: ${rainNow ? this.capitalize(weather.current.description) : this.formatForecastTime(rainSoon!.forecastAt)}. Consultá cómo puede afectar a tus plantas antes de ajustar sus cuidados.`,
          icon: 'rainy',
          action: 'Ver clima y cuidados',
          route: ['/clima'],
        };
    }
    const waiting = devices.filter((device) => device.status === 'provisioning');
    if (waiting.length)
      return {
        title: 'Tu jardín está tomando forma',
        description: `${waiting.length === 1 ? 'Tenés un equipo esperando' : `Tenés ${waiting.length} equipos esperando`} su primera lectura. Las mediciones aparecerán cuando se conecten.`,
        icon: 'sensors',
        action: 'Revisar dispositivos',
        route: ['/dispositivos'],
        plantId: waiting[0].plantId,
      };
    if (!this.locationPlants().length)
      return {
        title: 'Todo empieza con una planta',
        description:
          'Sumá tu primera planta y empezá a construir su historia, con sus fotos y cuidados en un solo lugar.',
        icon: 'psychiatry',
        action: 'Agregar mi primera planta',
        route: ['/plantas/crear'],
      };
    return {
      title: 'Un momento para mirar cómo crecen',
      description:
        'No hay alertas nuevas de dispositivos para revisar. Recorré tus fichas y observá cómo vienen tus plantas.',
      icon: 'potted_plant',
      action: 'Explorar mis plantas',
      route: ['/plantas'],
    };
  });

  readonly gardenWeatherIcon = computed(() => {
    const weather = this.locationWeather();
    if (!weather || this.gardenPriority().route[0] !== '/clima') return null;
    const code = weather.current.conditionCode;
    if (code >= 200 && code < 300) return 'thunderstorm';
    if (code >= 300 && code < 600) return 'rainy';
    if (code >= 600 && code < 700) return 'weather_snowy';
    if (code >= 700 && code < 800) return 'foggy';
    if (code === 800) return weather.current.icon.endsWith('n') ? 'bedtime' : 'sunny';
    return code < 803 ? 'partly_cloudy_day' : 'cloudy';
  });

  readonly featuredPlant = computed(() => {
    const plants = this.locationPlants();
    const related = plants.find((plant) => plant.id === this.gardenPriority().plantId);
    const latest = this.livePlantSummaries()
      .filter((summary) => plants.some((plant) => plant.id === summary.id))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
    return related ?? plants.find((plant) => plant.id === latest?.id) ?? plants[0] ?? null;
  });

  readonly collectionPlants = computed(() => {
    const featured = this.featuredPlant();
    return featured
      ? [featured, ...this.locationPlants().filter((plant) => plant.id !== featured.id)]
      : [];
  });

  retryPlants(): void {
    this.plantsReload.next();
  }

  toggleCarousel(carousel: Carousel): void {
    this.carouselPaused.update((paused) => !paused);
    carousel.stopAutoplay();
    if (!this.carouselPaused() && this.collectionPlants().length > 1) {
      carousel.autoplayInterval = 5000;
      carousel.startAutoplay();
    }
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(this.deviceStore.acquire());
    this.weatherStore.startAutoRefresh();
    this.weatherStore.load();
    this.loadPlants();
    this.loadActiveOutbreaks();
  }

  private loadActiveOutbreaks(): void {
    if (!this.outbreakApi) return;
    this.activeLocationId$
      .pipe(
        distinctUntilChanged(),
        switchMap((locationId) => {
          if (!locationId) {
            return of<ActiveOutbreak[]>([]);
          }
          return this.outbreakApi!.getActiveOutbreaks(locationId).pipe(
            catchError((error: unknown) => {
              console.error('No se pudieron cargar las alertas de focos activos.', error);
              return of<ActiveOutbreak[]>([]);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((outbreaks) => this.activeOutbreaks.set(outbreaks));
  }

  private loadPlants(): void {
    this.plantsLoading.set(true);
    merge(timer(0, 60_000), this.plantsReload)
      .pipe(
        switchMap(() => {
          this.plantsLoading.set(true);
          return this.plantService.getPlants().pipe(
            switchMap((plants) => {
              if (plants.length === 0) {
                return of({ plants, summaries: [] as PlantSummaryDto[] });
              }

              return this.plantService
                .getPlantSummaries()
                .pipe(map((summaries) => ({ plants, summaries })));
            }),
            catchError((error: unknown) => {
              console.error('No se pudieron cargar las plantas del dashboard.', error);
              this.plantsLoadError.set(true);
              this.plantsLoading.set(false);
              return of(null);
            }),
          );
        }),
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
    const normalizedStatus = this.normalize(status);
    if (normalizedStatus === 'critico' || normalizedStatus === 'critica') return 'critical';
    if (normalizedStatus === 'atender' || normalizedStatus === 'empeorando') return 'attention';
    if (
      normalizedStatus === 'saludable' ||
      normalizedStatus === 'recuperandose' ||
      normalizedStatus === 'estable'
    ) {
      return 'healthy';
    }
    return 'unknown';
  }

  private isUrgentWatering(nextWatering: string): boolean {
    return /^(?:riego inmediato|ahora|hoy|vencido)|^en \d+\s*hs?\b/i.test(nextWatering.trim());
  }

  private calculateCriticalScore(plant: PlantCatalogItem): number {
    const status = this.normalize(plant.status);
    const healthScore: Record<string, number> = {
      critica: 100,
      critico: 100,
      empeorando: 75,
      atender: 50,
      saludable: 10,
      'sin diagnostico': 0,
    };
    const score = healthScore[status] ?? 10;
    const nextWatering = this.normalize(plant.nextWatering);

    if (
      nextWatering.includes('inmediato') ||
      nextWatering.includes('vencido') ||
      nextWatering.includes('critico')
    ) {
      return score + 100;
    }

    if (nextWatering.includes('hoy')) return score + 50;
    if (nextWatering.includes('manana') || nextWatering.includes('1 dia')) return score + 20;

    if (nextWatering.includes('hs') || nextWatering.includes('hora')) {
      const match = nextWatering.match(/\d+/);
      if (match) {
        const hours = Number.parseInt(match[0], 10);
        if (hours <= 3) return score + 80;
        if (hours <= 12) return score + 50;
        if (hours <= 24) return score + 20;
      }
    }

    return score;
  }

  private normalize(value: string): string {
    return value
      .toLocaleLowerCase('es-AR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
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
