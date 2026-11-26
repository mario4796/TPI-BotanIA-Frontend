import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PlantCatalogApiService } from './plant-catalog-api.service';

describe('PlantCatalogApiService', () => {
  let service: PlantCatalogApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), PlantCatalogApiService],
    });
    service = TestBed.inject(PlantCatalogApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    TestBed.resetTestingModule();
  });

  it('getPlants sends GET to /plants and maps items', () => {
    let result: unknown;
    service.getPlants().subscribe((res) => (result = res));

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 'p-1',
        name: 'Monstera',
        scientificName: 'Monstera deliciosa',
        location: 'Living',
        status: 'Saludable',
        moisture: 45,
        nextWatering: 'En 2 días',
        category: 'Interior',
        image: 'monstera.jpg',
        alt: 'Monstera deliciosa',
      },
    ]);

    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
  });

  it('getPlants with locationId adds query param', () => {
    service.getPlants('loc-123').subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants?locationId=loc-123`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('archivePlant sends PATCH to /plants/:id/archive', () => {
    service.archivePlant('plant-456').subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-456/archive`);
    expect(req.request.method).toBe('PATCH');
    req.flush(null);
  });

  it('deletePlant sends DELETE to /plants/:id', () => {
    service.deletePlant('plant-456').subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-456`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
