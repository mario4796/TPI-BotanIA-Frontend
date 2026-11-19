import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { EvaluationFeedbackApiService } from './evaluation-feedback-api.service';

describe('EvaluationFeedbackApiService', () => {
  let service: EvaluationFeedbackApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EvaluationFeedbackApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('gets feedback for an evaluation with optional plantId', async () => {
    const promise = firstValueFrom(service.getFeedback('eval-1/test', 'plant-9'));
    const req = httpTesting.expectOne(
      (request) =>
        request.url === `${environment.apiUrl}/evaluations/eval-1%2Ftest/feedback` &&
        request.params.get('plantId') === 'plant-9',
    );

    expect(req.request.method).toBe('GET');
    req.flush({
      id: 'fb-1',
      evaluationId: 'eval-1/test',
      locationId: 'loc-1',
      plantId: 'plant-9',
      usefulness: 'useful',
      actionTaken: 'all',
      observation: 'Mejoraron las hojas',
      createdAt: '2026-11-18T10:00:00Z',
      updatedAt: '2026-11-18T10:00:00Z',
    });

    const feedback = await promise;
    expect(feedback.id).toBe('fb-1');
    expect(feedback.usefulness).toBe('useful');
  });

  it('upserts feedback with PUT and returns saved payload', async () => {
    const payload = {
      plantId: 'plant-1',
      usefulness: 'partial' as const,
      actionTaken: 'some' as const,
      observation: 'Se aplico riego moderado',
    };

    const promise = firstValueFrom(service.upsertFeedback('eval-2', payload));
    const req = httpTesting.expectOne(`${environment.apiUrl}/evaluations/eval-2/feedback`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush({
      id: 'fb-2',
      evaluationId: 'eval-2',
      locationId: 'loc-1',
      plantId: 'plant-1',
      usefulness: 'partial',
      actionTaken: 'some',
      observation: 'Se aplico riego moderado',
      createdAt: '2026-11-18T10:00:00Z',
      updatedAt: '2026-11-18T11:00:00Z',
    });

    const saved = await promise;
    expect(saved.id).toBe('fb-2');
    expect(saved.actionTaken).toBe('some');
  });

  it('deletes feedback with optional plantId', async () => {
    const promise = firstValueFrom(service.deleteFeedback('eval-3', 'plant-1'));
    const req = httpTesting.expectOne(
      (request) =>
        request.url === `${environment.apiUrl}/evaluations/eval-3/feedback` &&
        request.params.get('plantId') === 'plant-1',
    );

    expect(req.request.method).toBe('DELETE');
    req.flush(null);

    await expect(promise).resolves.toBeNull();
  });
});
