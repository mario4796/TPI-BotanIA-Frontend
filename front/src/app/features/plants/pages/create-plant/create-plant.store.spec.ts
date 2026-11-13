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

describe('CreatePlantStore', () => {
  let store: CreatePlantStore;

  beforeEach(() => {
    TestBed.resetTestingModule();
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
          useValue: {
            identifyPlant: () => of({}),
            reidentifyPlant: () => of({}),
          },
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
