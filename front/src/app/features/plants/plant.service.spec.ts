import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../auth/auth.store';
import { CreatePlantRequest, PlantCatalogItem, PlantRegistrationView } from './plant.model';
import { PlantService } from './plant.service';

describe('PlantService persistence', () => {
  let service: PlantService;
  let authStore: AuthStore;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    authStore = TestBed.inject(AuthStore);
    authStore.clearSession();
    service = TestBed.inject(PlantService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    authStore.clearSession();
  });

  it('loads persisted plants and maps them for the catalog', () => {
    let plants: PlantCatalogItem[] = [];
    service.getPlants().subscribe((result) => (plants = result));

    httpTesting.expectOne(`${environment.apiUrl}/plants/summaries`).flush([
      {
        id: '82b03dae-7750-4f10-8e30-4c521ebf16a0',
        name: 'Mi violeta',
        speciesCommonName: 'Pansy o Viola',
        speciesScientificName: 'Viola spp.',
        speciesCategory: null,
        locationName: 'Balcón',
        potType: 'Maceta',
        photoStorageKey: 'a1b2c3.jpg',
      },
    ]);

    expect(plants[0]).toEqual({
      id: '82b03dae-7750-4f10-8e30-4c521ebf16a0',
      name: 'Mi violeta',
      scientificName: 'Viola spp.',
      location: 'Balcón / Maceta',
      status: 'Sin diagnóstico',
      moisture: null,
      nextWatering: 'Sin planificar',
      category: 'Flores',
      image: `${environment.apiUrl}/plants/photos/a1b2c3.jpg`,
      alt: 'Foto de Mi violeta',
    });
  });

  it('sends saved plant details and the chosen image as multipart form data', () => {
    const ownerUserId = 'ec4ef4be-459d-4c44-b506-9e6037c32e6b';
    authStore.setSession(
      'test-token',
      {
        id: ownerUserId,
        email: 'test@example.com',
        displayName: 'Test user',
        planTier: 'freemium',
        timeZone: 'America/Argentina/Buenos_Aires',
      },
      true,
    );
    const request: CreatePlantRequest = {
      name: 'Violeta del balcón',
      commonName: 'Pansy o Viola',
      scientificName: 'Viola spp.',
      lifecycleStage: 'juvenile',
      environment: 'covered',
      potType: 'Maceta',
      acquiredAt: '2026-10-11',
      notes: 'Maceta azul',
      locationName: 'Balcón',
      imageFile: new File(['photo bytes'], 'violeta.jpg', { type: 'image/jpeg' }),
    };

    service.createPlant(request).subscribe();
    const httpRequest = httpTesting.expectOne(`${environment.apiUrl}/plants`);
    expect(httpRequest.request.method).toBe('POST');
    expect(httpRequest.request.body).toBeInstanceOf(FormData);
    const form = httpRequest.request.body as FormData;
    expect(form.get('ownerUserId')).toBe(ownerUserId);
    expect(form.get('name')).toBe('Violeta del balcón');
    expect(form.get('commonName')).toBe('Pansy o Viola');
    expect(form.has('selectedLight')).toBe(false);
    expect(form.has('warningsJson')).toBe(false);
    expect(form.get('photo')).toBeInstanceOf(File);

    httpRequest.flush({
      id: '82b03dae-7750-4f10-8e30-4c521ebf16a0',
      ownerUserId: '00000000-0000-0000-0000-000000000001',
      name: request.name,
      lifecycleStage: request.lifecycleStage,
      environment: request.environment,
      potType: request.potType,
      potVolumeLiters: null,
      acquiredAt: request.acquiredAt,
      notes: request.notes,
      createdAt: '2026-10-11T00:00:00Z',
      updatedAt: '2026-10-11T00:00:00Z',
      speciesId: null,
      locationId: null,
      locationName: request.locationName,
      speciesCommonName: request.commonName,
      speciesScientificName: request.scientificName,
      speciesCategory: null,
      speciesDescription: null,
      photos: [],
    });
  });

  it('loads a saved plant detail and its photo without care recommendations', () => {
    const id = '82b03dae-7750-4f10-8e30-4c521ebf16a0';
    let registration: PlantRegistrationView | undefined;
    service.getPlantRegistration(id).subscribe((result) => (registration = result));

    httpTesting.expectOne(`${environment.apiUrl}/plants/${id}`).flush({
      id,
      ownerUserId: '00000000-0000-0000-0000-000000000001',
      name: 'Violeta del balcón',
      lifecycleStage: 'juvenile',
      environment: 'covered',
      potType: 'Maceta',
      potVolumeLiters: null,
      acquiredAt: null,
      notes: null,
      createdAt: '2026-10-11T00:00:00Z',
      updatedAt: '2026-10-11T00:00:00Z',
      speciesId: '01b03dae-7750-4f10-8e30-4c521ebf16a0',
      speciesCommonName: 'Pansy o Viola',
      speciesScientificName: 'Viola spp.',
      speciesCategory: null,
      speciesDescription: null,
      locationId: null,
      locationName: 'Balcón',
      locationCity: null,
      photos: [{ storageKey: 'a1b2c3.jpg', kind: 'profile', altText: 'Violeta' }],
    });

    expect(registration?.kind).toBe('plant');
    if (registration?.kind === 'plant') {
      expect(registration.data.nombre).toBe('Violeta del balcón');
      expect(registration.data.luz.tipo).toBe('No especificada');
      expect(registration.data.recomendaciones).toEqual([]);
      expect(registration.data.imagenUrl).toBe(`${environment.apiUrl}/plants/photos/a1b2c3.jpg`);
    }
  });
});
