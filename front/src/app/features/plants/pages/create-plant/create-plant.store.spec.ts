import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { LocationAreaService } from '../../../locations/services/location-area.service';
import { LocationContextStore } from '../../../locations/services/location-context.store';
import { PlantIdentificationService } from '../../services/plant-identification.service';
import { PlantService } from '../../services/plant.service';
import { SpeciesSearchService } from '../../services/species-search.service';
import { CreatePlantStore } from './create-plant.store';
import { PlantIdentificationResponse } from '../../models/plant-identification.model';

describe('CreatePlantStore', () => {
  let store: CreatePlantStore;
  let identificationService: {
    analyze: ReturnType<typeof vi.fn>;
    reidentify: ReturnType<typeof vi.fn>;
    completeSheet: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    TestBed.resetTestingModule();
    identificationService = {
      analyze: vi.fn(() => of({})),
      reidentify: vi.fn(() => of({})),
      completeSheet: vi.fn(() => of({
        planta: 'Tomate',
        confianza: 'media',
        advertencias: [],
        habito: null,
        diagnosticoVisual: null,
        fichaPlanta: {
          nombreCientifico: 'Solanum lycopersicum',
          tipoPlanta: 'Hortaliza',
          demandaAgua: 'media',
          luzRecomendada: 'Sol directo',
          humedadSueloRecomendada: 'Mantener húmedo',
          temperaturaAmbienteRecomendada: '18-25 °C',
          humedadAmbienteRecomendada: null,
          sustratoRecomendado: 'Drenante',
          criterioRiego: 'Comprobar el sustrato antes de regar',
        },
      } satisfies PlantIdentificationResponse)),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        CreatePlantStore,
        {
          provide: LocationContextStore,
          useValue: {
            activeLocationId: () => 'loc-1',
          },
        },
        {
          provide: LocationAreaService,
          useValue: {
            getByLocation: () => of([]),
            ensure: () => of({ id: 'area-1', name: 'Balcón' }),
          },
        },
        {
          provide: PlantService,
          useValue: {
            createPlant: () => of({ id: 'p-1', name: 'Monstera' }),
            createSeed: () => of({ id: 's-1', name: 'Tomate' }),
            getProvisionalPlant: () => of(undefined),
          },
        },
        {
          provide: PlantIdentificationService,
          useValue: identificationService,
        },
        {
          provide: SpeciesSearchService,
          useValue: {
            search: () => of([]),
          },
        },
      ],
    });

    store = TestBed.inject(CreatePlantStore);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('starts at step 1 with null registerType', () => {
    expect(store.activeStep()).toBe(1);
    expect(store.registerType()).toBeNull();
  });

  it('startRegistration("seed") selects seed and advances to step 2', () => {
    store.startRegistration('seed');
    expect(store.registerType()).toBe('seed');
    expect(store.activeStep()).toBe(2);
    expect(store.typeLabel()).toBe('Semilla');
  });

  it('startRegistration("plant") selects plant and advances to step 2', () => {
    store.startRegistration('plant');
    expect(store.registerType()).toBe('plant');
    expect(store.activeStep()).toBe(2);
    expect(store.typeLabel()).toBe('Planta');
  });

  it('completes a manual plant sheet with the typed species and preserves existing edits', () => {
    store.commonName = 'Tomate';
    store.scientificName = 'Solanum lycopersicum';
    store.onIdentificationResultChange({
      planta: 'Tomate',
      confianza: 'media',
      advertencias: [],
      habito: null,
      diagnosticoVisual: null,
      fichaPlanta: {
        nombreCientifico: 'Solanum lycopersicum',
        tipoPlanta: null,
        demandaAgua: 'desconocida',
        luzRecomendada: null,
        humedadSueloRecomendada: null,
        temperaturaAmbienteRecomendada: null,
        humedadAmbienteRecomendada: null,
        sustratoRecomendado: null,
        criterioRiego: null,
      },
    });
    store.onIdentificationResultChange({
      ...store.analysisResult()!,
      fichaPlanta: { ...store.analysisResult()!.fichaPlanta, tipoPlanta: 'Editado manualmente' },
    });

    store.completeManualSheetWithAi();

    expect(identificationService.completeSheet).toHaveBeenCalledWith(
      'Tomate',
      'Solanum lycopersicum',
    );
    expect(store.analysisResult()?.fichaPlanta.tipoPlanta).toBe('Editado manualmente');
    expect(store.analysisResult()?.fichaPlanta.luzRecomendada).toBe('Sol directo');
    expect(store.scientificName).toBe('Solanum lycopersicum');
    expect(store.isAnalyzing()).toBe(false);
  });

  it('selectCultivation adjusts light if set to Sombra for Almácigo', () => {
    store.light.set('Sombra');
    store.selectCultivation('Almácigo');
    expect(store.cultivation()).toBe('Almácigo');
    expect(store.light()).toBe('Luz indirecta');
  });

  it('reset restores initial state', () => {
    store.startRegistration('plant');
    store.commonName = 'Monstera';
    store.reset();
    expect(store.activeStep()).toBe(1);
    expect(store.registerType()).toBeNull();
    expect(store.commonName).toBe('');
  });
});
