import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Plant } from './plant.model';
import { PlantService } from './plant.service';

describe('PlantService', () => {
  let service: PlantService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PlantService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('converts a seed through the API and returns the created plant', () => {
    const expectedPlant: Plant = {
      id: 'plant-123',
      ownerUserId: 'user-123',
      name: 'Tomate Platense',
      lifecycleStage: 'seedling',
      environment: 'indoor',
      potType: 'Almácigo',
      acquiredAt: '2026-09-29',
      locationName: 'Almácigo Cocina',
      createdAt: '2026-10-11T00:00:00.000Z',
      updatedAt: '2026-10-11T00:00:00.000Z',
    };
    let convertedPlant: Plant | undefined;

    service.convertSeedToPlant('tomate-platense').subscribe((plant) => {
      convertedPlant = plant;
    });

    const request = httpTesting.expectOne(
      `${environment.apiUrl}/plants/seeds/tomate-platense/convert`,
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush(expectedPlant);

    expect(convertedPlant).toEqual(expectedPlant);
  });
});
