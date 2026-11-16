import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PlantDiagnosisApiService } from './plant-diagnosis-api.service';

describe('PlantDiagnosisApiService', () => {
  let service: PlantDiagnosisApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), PlantDiagnosisApiService],
    });
    service = TestBed.inject(PlantDiagnosisApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    TestBed.resetTestingModule();
  });

  it('getPlantPhotoUrl returns absolute URLs unchanged', () => {
    const url = 'https://res.cloudinary.com/botania/image.jpg';
    expect(service.getPlantPhotoUrl(url)).toBe(url);
  });

  it('getPlantPhotoUrl formats relative storage keys', () => {
    const key = 'uploads/plant1.jpg';
    expect(service.getPlantPhotoUrl(key)).toBe(
      `${environment.apiUrl}/plants/photos/uploads%2Fplant1.jpg`,
    );
  });

  it('getPlantPhotoTimeline sends GET and maps photo timeline items', () => {
    service.getPlantPhotoTimeline('plant-1').subscribe((entries) => {
      expect(entries.length).toBe(1);
      expect(entries[0].id).toBe('photo-1');
      expect(entries[0].url).toContain('photo1.jpg');
    });

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-1/detail`);
    expect(req.request.method).toBe('GET');
    req.flush({
      photos: [
        {
          id: 'photo-1',
          storageKey: 'photo1.jpg',
          kind: 'progress',
          altText: 'Brote',
          capturedAt: '2026-03-01T12:00:00Z',
          healthStatus: 'healthy',
          healthSummary: 'Hojas verdes',
        },
      ],
    });
  });

  it('archivePlantPhoto sends PATCH to /plants/:id/photos/:photoId/archive', () => {
    service.archivePlantPhoto('plant-1', 'photo-1').subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-1/photos/photo-1/archive`);
    expect(req.request.method).toBe('PATCH');
    req.flush(null);
  });

  it('deletePlantPhoto sends DELETE to /plants/:id/photos/:photoId', () => {
    service.deletePlantPhoto('plant-1', 'photo-1').subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-1/photos/photo-1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
