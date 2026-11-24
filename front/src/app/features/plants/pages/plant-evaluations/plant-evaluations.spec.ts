import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PlantRegistrationView } from '../../models/plant.model';
import {
  PlantDiagnosisApiService,
  PlantPhotoTimelineEntry,
} from '../../services/plant-diagnosis-api.service';
import { PlantService } from '../../services/plant.service';
import { PlantEvaluations } from './plant-evaluations';

const olderPhoto: PlantPhotoTimelineEntry = {
  id: 'older',
  url: '/older.jpg',
  kind: 'profile',
  altText: 'Foto inicial',
  capturedAt: '2026-11-09T23:15:36Z',
  healthStatus: 'healthy',
  healthSummary: 'Estado inicial al registrar la planta.',
};

const newerPhoto: PlantPhotoTimelineEntry = {
  id: 'newer',
  url: '/newer.jpg',
  kind: 'diagnosis',
  altText: 'Seguimiento reciente',
  capturedAt: '2026-11-09T23:28:40Z',
  healthStatus: 'recovering',
  healthSummary:
    'Mejora notable en el color y turgencia de las hojas; persisten daños antiguos visibles.',
};

function setup(photos: PlantPhotoTimelineEntry[], deletePlantPhoto = vi.fn(() => of(undefined))) {
  const registration = {
    kind: 'plant',
    data: { nombre: 'Kalanchoe' },
  } as PlantRegistrationView;

  TestBed.configureTestingModule({
    imports: [PlantEvaluations],
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { paramMap: of(convertToParamMap({ id: 'plant-1' })) },
      },
      {
        provide: PlantService,
        useValue: { getPlantRegistration: () => of(registration) },
      },
      {
        provide: PlantDiagnosisApiService,
        useValue: {
          getPlantPhotoTimeline: () => of(photos),
          archivePlantPhoto: () => of(undefined),
          deletePlantPhoto,
        },
      },
    ],
  });

  const fixture = TestBed.createComponent(PlantEvaluations);
  fixture.detectChanges();
  return fixture;
}

describe('PlantEvaluations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('orders photos from oldest to newest and shows the full description', () => {
    const fixture = setup([newerPhoto, olderPhoto]);
    const text = fixture.nativeElement.textContent as string;

    expect(text).toContain('Kalanchoe');
    expect(text).toContain('Foto inicial');
    expect(text).toContain('Estado inicial al registrar la planta.');
    expect(text).toContain('Seguimiento');
    expect(text).toContain('Mejora notable en el color y turgencia de las hojas');
    expect(text.indexOf('Estado inicial')).toBeLessThan(text.indexOf('Mejora notable'));
    expect(text).not.toContain('La próxima foto que cargues aparece acá.');
    expect(fixture.nativeElement.querySelector('a.back-link')?.getAttribute('href')).toBe(
      '/ficha/plant-1',
    );
  });

  it('marks worsening photos as attention and critical photos as critical', () => {
    const fixture = setup([
      { ...olderPhoto, healthStatus: 'worsening' },
      { ...newerPhoto, healthStatus: 'critical' },
    ]);
    const tones = [...fixture.nativeElement.querySelectorAll('.evaluation-step')].map((step) =>
      step.getAttribute('data-tone'),
    );

    expect(tones).toEqual(['attention', 'critical']);
  });

  it('tells the user the next photo will appear when there is only one', () => {
    const fixture = setup([olderPhoto]);

    expect(fixture.nativeElement.textContent).toContain('La próxima foto que cargues aparece acá.');
  });

  it('removes a photo after the deletion is confirmed', () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    const deletePlantPhoto = vi.fn(() => of(undefined));
    const fixture = setup([olderPhoto, newerPhoto], deletePlantPhoto);

    const deleteButton = fixture.nativeElement.querySelector(
      'button[aria-label^="Eliminar foto del "]',
    ) as HTMLButtonElement;
    deleteButton.click();
    fixture.detectChanges();

    expect(deletePlantPhoto).toHaveBeenCalledWith('plant-1', 'older');
    expect(fixture.nativeElement.textContent).not.toContain(
      'Estado inicial al registrar la planta.',
    );
    expect(fixture.nativeElement.textContent).toContain('La próxima foto que cargues aparece acá.');
  });
});
