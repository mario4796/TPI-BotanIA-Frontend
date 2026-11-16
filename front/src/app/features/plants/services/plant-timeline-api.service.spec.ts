import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PlantTimelineApiService } from './plant-timeline-api.service';

describe('PlantTimelineApiService', () => {
  let service: PlantTimelineApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PlantTimelineApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('requests and maps the plant timeline with encoded id', async () => {
    const promise = firstValueFrom(service.getTimeline('plant-1/test'));
    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-1%2Ftest/timeline`);

    expect(req.request.method).toBe('GET');
    req.flush({
      plant: {
        name: 'Monstera',
        scientificName: 'Monstera deliciosa',
        photoStorageKey: null,
        photoAlt: 'Monstera',
        caseLabel: 'HISTORIAL',
        location: 'Living · En maceta',
        backLink: '/ficha/plant-1',
      },
      milestones: [],
    });

    const data = await promise;
    expect(data.plant.name).toBe('Monstera');
    expect(data.milestones).toEqual([]);
  });

  it('posts a new observation to the assessment endpoint', async () => {
    const promise = firstValueFrom(service.addObservation('plant-1', 'assess-1', 'Hojas firmes'));
    const req = httpTesting.expectOne(
      `${environment.apiUrl}/plants/plant-1/timeline/assess-1/observations`,
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ text: 'Hojas firmes' });
    req.flush({
      id: 'obs-1',
      author: 'Fede',
      createdAt: '2026-11-15T18:00:00Z',
      text: 'Hojas firmes',
    });

    const created = await promise;
    expect(created.id).toBe('obs-1');
  });
});
