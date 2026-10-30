import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Dashboard } from './dashboard';
import { AuthStore } from '../auth/services/auth.store';
import { WeatherStore } from '../climate/services/weather.store';
import { PlantService } from '../plants/services/plant.service';
import { DeviceStore } from '../devices/services/device.store';
import { fixtureDevice } from '../devices/models/device.fixture';
import { DeviceDto } from '../devices/models/device.model';
import { LocationContextStore } from '../locations/services/location-context.store';
import { PlantCatalogItem } from '../plants/models/plant.model';
import { Carousel } from '@openng/optimus-ui/carousel';
import { vi } from 'vitest';

describe('Dashboard garden priority', () => {
  const devices = signal<(DeviceDto & { sensorIssues: string[] })[]>([]);
  const error = signal<string | null>(null);
  const activeLocationId = signal<string | null>('location-1');
  let dashboard: Dashboard;

  beforeEach(() => {
    devices.set([]);
    error.set(null);
    activeLocationId.set('location-1');
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthStore, useValue: { currentUser: signal(null) } },
        { provide: PlantService, useValue: {} },
        { provide: WeatherStore, useValue: { weather: signal(null), stale: signal(false) } },
        { provide: DeviceStore, useValue: { views: devices, loading: signal(false), error } },
        { provide: LocationContextStore, useValue: { activeLocationId } },
      ],
    });
    dashboard = TestBed.runInInjectionContext(() => new Dashboard());
    dashboard.plantsLoading.set(false);
  });

  it('invites an empty collection to register its first plant', () => {
    expect(dashboard.gardenPriority().route).toEqual(['/plantas/crear']);
    expect(dashboard.featuredPlant()).toBeNull();
  });

  it('reports pending telemetry without inventing measurements', () => {
    devices.set([
      { ...fixtureDevice({ status: 'provisioning', lastSeenAt: null }), sensorIssues: [] },
    ]);
    expect(dashboard.gardenPriority().description).toContain('primera lectura');
    expect(dashboard.gardenPriority().route).toEqual(['/dispositivos']);
  });

  it('prioritizes a sensor failure over pending equipment', () => {
    const device = fixtureDevice({ status: 'online' });
    devices.set([
      { ...fixtureDevice({ status: 'provisioning', id: 'waiting' }), sensorIssues: [] },
      { ...device, sensorIssues: ['Temperatura'] },
    ]);
    expect(dashboard.gardenPriority().icon).toBe('sensors_off');
    expect(dashboard.gardenPriority().route).toEqual(['/dispositivos', device.id]);
  });

  it('links an offline device to its connection details', () => {
    const device = fixtureDevice({ status: 'offline' });
    devices.set([{ ...device, sensorIssues: [] }]);
    expect(dashboard.gardenPriority().icon).toBe('wifi_off');
    expect(dashboard.gardenPriority().route).toEqual(['/dispositivos', device.id]);
  });

  it('acknowledges unavailable data rather than claiming there are no issues', () => {
    error.set('Sin conexión');
    expect(dashboard.gardenPriority().title).toBe('Nos faltan algunos datos');
  });

  it('switches plant counters, the featured photo and devices with the selected location', () => {
    const makePlant = (id: string, locationId: string): PlantCatalogItem => ({
      id,
      locationId,
      name: id,
      scientificName: '',
      location: locationId,
      status: 'Saludable',
      moisture: null,
      nextWatering: '',
      category: 'Otras',
      image: '',
      alt: id,
      lifecycleStage: 'mature',
    });
    dashboard.livePlants.set([
      makePlant('plant-a', 'location-1'),
      makePlant('plant-b', 'location-2'),
    ]);
    devices.set([
      { ...fixtureDevice({ locationId: 'location-1', status: 'online' }), sensorIssues: [] },
      {
        ...fixtureDevice({ id: 'device-2', locationId: 'location-2', status: 'offline' }),
        sensorIssues: [],
      },
    ]);
    expect(dashboard.plantsCount()).toBe(1);
    expect(dashboard.featuredPlant()?.id).toBe('plant-a');
    expect(dashboard.collectionPlants().map((plant) => plant.id)).toEqual(['plant-a']);
    expect(dashboard.devicesConnected()).toBe(1);
    activeLocationId.set('location-2');
    expect(dashboard.featuredPlant()?.id).toBe('plant-b');
    expect(dashboard.collectionPlants().map((plant) => plant.id)).toEqual(['plant-b']);
    expect(dashboard.devicesCount()).toBe(1);
    expect(dashboard.devicesConnected()).toBe(0);
    expect(dashboard.gardenPriority().route).toEqual(['/dispositivos', 'device-2']);
    activeLocationId.set(null);
    expect(dashboard.plantsCount()).toBe(0);
    expect(dashboard.devicesCount()).toBe(0);
    expect(dashboard.featuredPlant()).toBeNull();
    expect(dashboard.collectionPlants()).toEqual([]);
  });

  it('stops automatic rotation when paused', () => {
    const stopAutoplay = vi.fn();
    const startAutoplay = vi.fn();
    const carousel = { stopAutoplay, startAutoplay } as unknown as Carousel;
    dashboard.carouselPaused.set(false);
    dashboard.toggleCarousel(carousel);
    expect(dashboard.carouselPaused()).toBe(true);
    expect(stopAutoplay).toHaveBeenCalledOnce();
    expect(startAutoplay).not.toHaveBeenCalled();
  });
});
