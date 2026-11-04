import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { LocationAreaService } from './location-area.service';
import { LocationArea } from '../models/location-area.model';

describe('LocationAreaService.ensure', () => {
  let service: LocationAreaService;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/locations/home/areas`;
  const area: LocationArea = {
    id: 'real-id',
    locationId: 'home',
    name: 'Living',
    areaType: null,
    exposure: null,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LocationAreaService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('reuses the persisted ID regardless of casing and surrounding input spaces', () => {
    let result: LocationArea | undefined;
    service.ensure('home', '  LIVING  ').subscribe((value) => (result = value));
    http.expectOne(url).flush([area]);
    expect(result).toEqual(area);
    http.expectNone(url);
  });

  for (const name of ['Balcón', 'Patio', 'Living', 'Cocina', 'Galería', 'Huerta del fondo']) {
    it(`persists ${name} before returning its ID`, () => {
      let result: LocationArea | undefined;
      service.ensure('home', name).subscribe((value) => (result = value));
      http.expectOne(url).flush([]);
      const request = http.expectOne(url);
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ name });
      expect(result).toBeUndefined();
      request.flush({ ...area, name });
      expect(result?.id).toBe('real-id');
    });
  }

  it('recovers the persisted ID when another request created the same name', () => {
    let result: LocationArea | undefined;
    service.ensure('home', 'Living').subscribe((value) => (result = value));
    http.expectOne(url).flush([]);
    http.expectOne(url).flush({}, { status: 400, statusText: 'Bad Request' });
    http.expectOne(url).flush([area]);
    expect(result).toEqual(area);
  });

  it('propagates a save failure if no matching environment was persisted', () => {
    let status: number | undefined;
    service.ensure('home', 'Living').subscribe({ error: (error) => (status = error.status) });
    http.expectOne(url).flush([]);
    http.expectOne(url).flush({}, { status: 500, statusText: 'Server Error' });
    http.expectOne(url).flush([]);
    expect(status).toBe(500);
  });

  it('does not create anything when the initial lookup fails', () => {
    let failed = false;
    service.ensure('home', 'Living').subscribe({ error: () => (failed = true) });
    http.expectOne(url).flush({}, { status: 503, statusText: 'Unavailable' });
    expect(failed).toBe(true);
    http.expectNone(url);
  });
});
