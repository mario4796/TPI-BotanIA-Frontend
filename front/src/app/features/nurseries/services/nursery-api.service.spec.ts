import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { NearbyNurseries, NurseryReviews } from '../models/nursery.model';
import { NurseryApiService } from './nursery-api.service';

describe('NurseryApiService', () => {
  let service: NurseryApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(NurseryApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('pide los viveros del domicilio activo', () => {
    const locationId = '11111111-1111-4111-8111-111111111111';
    let body: NearbyNurseries | undefined;
    service.getNearby(locationId).subscribe((result) => (body = result));

    const request = httpTesting.expectOne(
      (candidate) =>
        candidate.url === `${environment.apiUrl}/nurseries/nearby` &&
        candidate.params.get('locationId') === locationId,
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      origin: {
        locationId,
        name: 'Casa',
        city: 'Buenos Aires',
        latitude: -34.6037,
        longitude: -58.3816,
      },
      radiusKm: 10,
      nurseries: [],
    });
    expect(body?.radiusKm).toBe(10);
  });

  it('pide las opiniones de un vivero', () => {
    const nurseryId = 'a1111111-1111-4111-8111-111111111111';
    let body: NurseryReviews | undefined;
    service.getReviews(nurseryId).subscribe((result) => (body = result));

    const request = httpTesting.expectOne(`${environment.apiUrl}/nurseries/${nurseryId}/reviews`);
    request.flush({
      nurseryId,
      name: 'Vivero orgánico EcoSemilla',
      rating: 4.5,
      reviewCount: 39,
      googleMapsUri: 'https://maps.google.com/?cid=1',
      reviews: [
        {
          id: 'b1111111-1111-4111-8111-111111111111',
          authorName: 'Mariana R.',
          authorUri: 'https://maps.google.com/contrib/mariana',
          rating: 5,
          comment: 'Buena variedad.',
          createdAt: '2026-10-02T18:30:00Z',
        },
        {
          id: 'c1111111-1111-4111-8111-111111111111',
          authorName: 'Luis G.',
          authorUri: 'https://maps.google.com/contrib/luis',
          rating: 1,
          comment: 'Plantas en mal estado.',
          createdAt: '2026-09-12T15:00:00Z',
        },
      ],
    });
    expect(body?.googleMapsUri).toBe('https://maps.google.com/?cid=1');
    expect(body?.reviews[0].authorUri).toBe('https://maps.google.com/contrib/mariana');
    expect(body?.reviews[1].rating).toBe(1);
  });
});
