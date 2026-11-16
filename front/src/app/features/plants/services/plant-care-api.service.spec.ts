import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PlantCareApiService } from './plant-care-api.service';

describe('PlantCareApiService', () => {
  let service: PlantCareApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), PlantCareApiService],
    });
    service = TestBed.inject(PlantCareApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    TestBed.resetTestingModule();
  });

  it('completeDiagnosisTask sends POST to tasks/:taskId/complete', () => {
    service.completeDiagnosisTask('plant-1', 'task-99').subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-1/tasks/task-99/complete`);
    expect(req.request.method).toBe('POST');
    req.flush({
      id: 'task-99',
      plantId: 'plant-1',
      actionType: 'diagnosis',
      title: 'Revisión semanal',
      status: 'completed',
    });
  });

  it('recordWatering sends POST to /plants/:id/watering with body', () => {
    service.recordWatering('plant-1', { watered: true, amount: 250, unit: 'ml' }).subscribe();

    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-1/watering`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ watered: true, amount: 250, unit: 'ml' });
    req.flush({
      success: true,
      nextWateringDate: '2026-03-05',
    });
  });
});
