import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { SeedlingApiService } from './seedling-api.service';

describe('SeedlingApiService', () => {
  let service: SeedlingApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), SeedlingApiService],
    });
    service = TestBed.inject(SeedlingApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    TestBed.resetTestingModule();
  });

  it('getSeedSheetById sends GET to /plants/:id/seed', () => {
    service.getSeedSheetById('seed-1').subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/seed-1/seed`);
    expect(req.request.method).toBe('GET');
    req.flush({
      id: 'seed-1',
      name: 'Tomate Platense',
      scientificName: 'Solanum lycopersicum',
      category: 'Huerta',
      location: 'Balcón',
      environment: 'outdoor',
      potType: 'Maceta',
      quantity: 5,
      acquiredAt: '2026-03-01',
      notes: 'Semillas orgánicas',
    });
  });

  it('confirmSeedWatering sends POST to /plants/:id/watering', () => {
    let result: boolean | undefined;
    service.confirmSeedWatering('seed-1').subscribe((res) => (result = res));

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/seed-1/watering`);
    expect(req.request.method).toBe('POST');
    req.flush(true);
    expect(result).toBe(true);
  });

  it('transplantSeedling sends POST to /plants/:id/transplant', () => {
    service.transplantSeedling('seed-1').subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/seed-1/transplant`);
    expect(req.request.method).toBe('POST');
    req.flush(null);
  });
});
