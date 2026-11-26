import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { Climate } from './climate';
import { PlantClimateImpact } from './models/weather.model';
import { WeatherService } from './services/weather.service';
import { WeatherStore } from './services/weather.store';
import { PlantCatalogApiService } from '../plants/services/plant-catalog-api.service';
import { environment } from '../../../environments/environment';

describe('Climate plant photos', () => {
  let component: Climate;
  const weatherService = { getPlantImpactsByLocationId: vi.fn() };
  const catalog = { getPlants: vi.fn() };
  const impact: PlantClimateImpact = {
    plantId: 'plant-1',
    plantName: 'Girasol',
    speciesCommonName: null,
    speciesScientificName: null,
    locationName: 'Casa',
    environment: 'outdoor',
    photoStorageKey: null,
    priority: 'informational',
    title: 'Sin cambios',
    reason: '',
    action: '',
  };

  beforeEach(() => {
    vi.resetAllMocks();
    weatherService.getPlantImpactsByLocationId.mockReturnValue(of([impact]));
    catalog.getPlants.mockReturnValue(of([]));
    TestBed.configureTestingModule({
      imports: [Climate],
      providers: [
        { provide: WeatherService, useValue: weatherService },
        { provide: PlantCatalogApiService, useValue: catalog },
        { provide: WeatherStore, useValue: { weather: signal(null) } },
      ],
    }).overrideComponent(Climate, { set: { template: '' } });
    component = TestBed.createComponent(Climate).componentInstance;
  });

  it('uses the same photo as the plant catalog when climate has no photo', () => {
    catalog.getPlants.mockReturnValue(
      of([
        { id: 'plant-1', image: '/api/plants/photos/girasol.jpg' },
        { id: 'plant-2', image: '/api/plants/photos/romero.jpg' },
      ]),
    );
    component['loadPlantImpacts']('home');
    expect(catalog.getPlants).toHaveBeenCalledWith('home');
    expect(component.plantPhotoUrl(null, 'plant-1')).toBe('/api/plants/photos/girasol.jpg');
    expect(component.plantPhotoUrl(null, 'plant-2')).toBe('/api/plants/photos/romero.jpg');
  });

  it('preserves complete URLs and encodes only storage keys', () => {
    expect(component.plantPhotoUrl('https://example.com/girasol.jpg')).toBe(
      'https://example.com/girasol.jpg',
    );
    expect(component.plantPhotoUrl('/api/plants/photos/girasol.jpg')).toBe(
      '/api/plants/photos/girasol.jpg',
    );
    expect(component.plantPhotoUrl('uploads/girasol.jpg')).toBe(
      `${environment.apiUrl}/plants/photos/uploads%2Fgirasol.jpg`,
    );
  });

  it('keeps the climate photo when the catalog has only a placeholder or fails', () => {
    catalog.getPlants.mockReturnValue(of([{ id: 'plant-1', image: '/plants/potted-plant.png' }]));
    component['loadPlantImpacts']('home');
    expect(component.plantPhotoUrl('girasol.jpg', 'plant-1')).toBe(
      `${environment.apiUrl}/plants/photos/girasol.jpg`,
    );
    catalog.getPlants.mockReturnValue(throwError(() => new Error('offline')));
    component['loadPlantImpacts']('home');
    expect(component.plantImpacts()).toEqual([impact]);
    expect(component.plantImpactsError()).toBe(false);
    expect(component.plantPhotoUrl('girasol.jpg', 'plant-1')).toBe(
      `${environment.apiUrl}/plants/photos/girasol.jpg`,
    );
  });

  it('does not apply photos from an older location request', () => {
    const oldCatalog = new Subject<{ id: string; image: string }[]>();
    catalog.getPlants.mockReturnValueOnce(oldCatalog);
    component['loadPlantImpacts']('old-home');
    catalog.getPlants.mockReturnValue(of([{ id: 'plant-1', image: '/new-home.jpg' }]));
    component['loadPlantImpacts']('new-home');
    oldCatalog.next([{ id: 'plant-1', image: '/old-home.jpg' }]);
    oldCatalog.complete();
    expect(component.plantPhotoUrl(null, 'plant-1')).toBe('/new-home.jpg');
  });

  it('uses the placeholder only when there is no usable photo', () => {
    expect(component.plantPhotoUrl(null)).toBe('/plants/potted-plant.png');
    expect(component.plantPhotoUrl('demo/plants/default.jpg')).toBe('/plants/potted-plant.png');
  });
});
