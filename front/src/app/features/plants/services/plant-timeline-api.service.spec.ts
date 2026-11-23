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

  it('maps evaluation context and feedback fields on timeline milestones', async () => {
    const promise = firstValueFrom(service.getTimeline('plant-2'));
    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-2/timeline`);

    req.flush({
      plant: {
        name: 'Ficus',
        scientificName: 'Ficus lyrata',
        photoStorageKey: null,
        photoAlt: 'Ficus',
        caseLabel: 'HISTORIAL',
        location: 'Living · En maceta',
        backLink: '/ficha/plant-2',
      },
      milestones: [
        {
          id: 'assess-2',
          occurredAt: '2026-11-18T12:00:00Z',
          status: 'attention',
          title: 'Revision contextual',
          source: 'IA · Seguimiento',
          actionBadge: null,
          extraBadge: null,
          description: 'Brote estable.',
          protocol: null,
          hasPhoto: false,
          photoStorageKey: null,
          photoCaption: null,
          telemetry: null,
          observations: [],
          observationPlaceholder: 'Agregar nota...',
          evaluationId: 'eval-99',
          feedback: {
            id: 'fb-99',
            evaluationId: 'eval-99',
            locationId: 'loc-1',
            plantId: 'plant-2',
            usefulness: 'useful',
            actionTaken: 'all',
            observation: 'Sirvio el ajuste',
            createdAt: '2026-11-18T12:10:00Z',
            updatedAt: '2026-11-18T12:10:00Z',
          },
          contextualSummary: 'Considerando el riego previo, se observa mejora.',
          contextualRecommendations: ['Esperar 48 h antes de volver a regar'],
          contextUsed: {
            invokedAi: true,
            contextVersion: 'v1',
            promptVersion: 'follow-up-contextual-v1',
            windowDays: 30,
            careEventsCount: 2,
            previousAssessmentsCount: 1,
            feedbacksCount: 1,
            observationsCount: 1,
            gardenGeneralFeedbacksCount: 0,
            includedSensor: true,
            includedWeather: true,
            careEventIds: ['care-1'],
            assessmentIds: ['assess-1'],
            feedbackIds: ['fb-1'],
            observationIds: ['obs-1'],
            omittedItems: [],
          },
        },
      ],
    });

    const data = await promise;
    expect(data.milestones).toHaveLength(1);
    expect(data.milestones[0].evaluationId).toBe('eval-99');
    expect(data.milestones[0].feedback?.usefulness).toBe('useful');
    expect(data.milestones[0].contextualSummary).toBe(
      'Considerando el riego previo, se observa mejora.',
    );
    expect(data.milestones[0].contextualRecommendations).toEqual([
      'Esperar 48 h antes de volver a regar',
    ]);
    expect(data.milestones[0].contextUsed?.includedSensor).toBe(true);
    expect(data.milestones[0].entryType).toBe('assessment');
    expect(data.milestones[0].canAddObservation).toBe(true);
  });

  it('maps care event and completed task milestones with entryType and canAddObservation', async () => {
    const promise = firstValueFrom(service.getTimeline('plant-3'));
    const req = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-3/timeline`);

    req.flush({
      plant: {
        name: 'Albahaca',
        scientificName: 'Ocimum basilicum',
        photoStorageKey: null,
        photoAlt: 'Albahaca',
        caseLabel: 'HISTORIAL',
        location: 'Balcón · En maceta',
        backLink: '/ficha/plant-3',
      },
      milestones: [
        {
          id: 'care-1',
          occurredAt: '2026-11-19T14:00:00Z',
          status: 'healthy',
          title: 'Cuidado registrado (Riego)',
          source: 'Cuidado manual',
          actionBadge: '350 ml',
          extraBadge: 'Tarea cumplida',
          description: 'Se registró un riego de 350 ml.',
          protocol: null,
          hasPhoto: false,
          photoStorageKey: null,
          photoCaption: null,
          telemetry: null,
          observations: [],
          observationPlaceholder: '',
          entryType: 'care',
          canAddObservation: false,
        },
        {
          id: 'task-1',
          occurredAt: '2026-11-18T11:00:00Z',
          status: 'healthy',
          title: 'Tarea cumplida (Diagnóstico)',
          source: 'Tarea programada',
          actionBadge: 'Diagnóstico',
          extraBadge: 'Cumplida',
          description: 'Se completó la tarea «Revisar hojas».',
          protocol: null,
          hasPhoto: false,
          photoStorageKey: null,
          photoCaption: null,
          telemetry: null,
          observations: [],
          observationPlaceholder: '',
          entryType: 'task',
          canAddObservation: false,
        },
      ],
    });

    const data = await promise;
    expect(data.milestones).toHaveLength(2);
    expect(data.milestones[0].entryType).toBe('care');
    expect(data.milestones[0].canAddObservation).toBe(false);
    expect(data.milestones[1].entryType).toBe('task');
    expect(data.milestones[1].canAddObservation).toBe(false);
  });

  it('requests the timeline PDF export with the selected filter', async () => {
    const promise = firstValueFrom(service.exportTimelinePdf('plant-1/test', 'care'));
    const req = httpTesting.expectOne(
      `${environment.apiUrl}/plants/plant-1%2Ftest/timeline/pdf?filter=care`,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    const pdfBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    req.flush(pdfBlob);

    const result = await promise;
    expect(result).toBeInstanceOf(Blob);
    expect(result.type).toBe('application/pdf');
  });
});
