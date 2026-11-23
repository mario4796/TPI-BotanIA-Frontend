import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { environment } from '../../../../environments/environment';
import { CaregiverArea } from '../models/travel-mode.models';
import { CaregiverService } from './caregiver.service';

describe('CaregiverService', () => {
  let service: CaregiverService;
  let httpMock: HttpTestingController;

  const mockAreas: CaregiverArea[] = [
    {
      id: 'area-1',
      locationId: 'loc-1',
      name: 'Balcón',
      areaType: 'balcony',
      exposure: 'outdoor',
      plants: [
        {
          id: 'plant-1',
          name: 'Tomate',
          scientificName: 'Solanum lycopersicum',
          category: 'Huerto',
          image: '/uploads/tomate.jpg',
          nextWatering: 'Hoy',
          moisture: 32,
          status: 'healthy',
          lifecycleStage: 'mature',
          tasks: [
            {
              id: 'task-1',
              plantId: 'plant-1',
              plantName: 'Tomate',
              actionType: 'water',
              title: 'Regar tomate',
              instructions: 'Drenar bien',
              status: 'pending',
              dueAt: '2026-11-22T14:00:00Z',
            },
          ],
        },
      ],
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CaregiverService],
    });
    service = TestBed.inject(CaregiverService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches garden by token with GET /api/caregiver/{token}/garden without credentials', () => {
    let result: CaregiverArea[] | undefined;
    service.getGarden('tok-123').subscribe((res) => (result = res));

    const req = httpMock.expectOne(`${environment.apiUrl}/caregiver/tok-123/garden`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(false);

    req.flush(mockAreas);
    expect(result).toEqual(mockAreas);
  });

  it('records care with POST /api/caregiver/{token}/plants/{plantId}/care/{taskType}', () => {
    let completed = false;
    service
      .recordCare('tok-123', 'plant-1', 'water', { taskId: 'task-1', notes: 'Listo' })
      .subscribe(() => (completed = true));

    const req = httpMock.expectOne(`${environment.apiUrl}/caregiver/tok-123/plants/plant-1/care/water`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ taskId: 'task-1', notes: 'Listo' });
    expect(req.request.withCredentials).toBe(false);

    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(completed).toBe(true);
  });

  it('records care with empty body when body is not provided', () => {
    let completed = false;
    service.recordCare('tok-123', 'plant-1', 'water').subscribe(() => (completed = true));

    const req = httpMock.expectOne(`${environment.apiUrl}/caregiver/tok-123/plants/plant-1/care/water`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});

    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(completed).toBe(true);
  });
});
