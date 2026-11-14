import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PlantIdentificationService } from './plant-identification.service';

describe('PlantIdentificationService', () => {
  let service: PlantIdentificationService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PlantIdentificationService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('submits a temporary image analysis without calling the plant-creation endpoint', () => {
    const photo = new File(['image bytes'], 'street-plant.jpg', { type: 'image/jpeg' });
    let identifiedPlant: string | null = null;

    service.analyze(photo).subscribe((result) => {
      identifiedPlant = result.planta;
    });

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/analyze`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('photo')).toBe(photo);
    expect((request.request.body as FormData).has('ownerUserId')).toBe(false);
    expect(httpTesting.match(`${environment.apiUrl}/plants`).length).toBe(0);

    request.flush({
      planta: 'Jacarandá',
      confianza: 'alta',
      habito: 'Árbol caducifolio',
      diagnosticoVisual: 'No concluyente.',
      advertencias: [],
      fichaPlanta: {
        nombreCientifico: 'Jacaranda mimosifolia',
        tipoPlanta: 'Árbol',
        demandaAgua: 'media',
        luzRecomendada: 'Sol directo',
        humedadSueloRecomendada: null,
        temperaturaAmbienteRecomendada: null,
        humedadAmbienteRecomendada: null,
        sustratoRecomendado: null,
        criterioRiego: 'Comprobar la humedad.',
      },
    });

    expect(identifiedPlant).toBe('Jacarandá');
  });

  it('reidentifies the image through PlantNet without sending the suggested name to the external service', () => {
    const photo = new File(['image bytes'], 'violet.jpg', { type: 'image/jpeg' });

    service.reidentify(photo).subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/analyze/reidentify`);
    expect(request.request.method).toBe('POST');
    const body = request.request.body as FormData;
    expect(body.get('photo')).toBe(photo);
    expect(body.has('suggestedName')).toBe(false);
    request.flush({
      planta: 'Pensamiento',
      confianza: 'alta',
      habito: 'Herbácea',
      diagnosticoVisual: 'Flores visibles.',
      advertencias: [],
      fichaPlanta: {
        nombreCientifico: 'Viola tricolor',
        tipoPlanta: 'Herbácea',
        demandaAgua: 'media',
        luzRecomendada: 'Sol parcial',
        humedadSueloRecomendada: null,
        temperaturaAmbienteRecomendada: null,
        humedadAmbienteRecomendada: null,
        sustratoRecomendado: 'Drenado',
        criterioRiego: 'Comprobar la humedad.',
      },
    });
  });
});
