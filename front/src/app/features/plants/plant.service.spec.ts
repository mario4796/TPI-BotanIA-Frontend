import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../auth/services/auth.store';
import {
  CreatePlantRequest,
  CreateSeedRequest,
  PlantCatalogItem,
  PlantRegistrationView,
  SeedSheetData,
  SeedlingSheetData,
} from './models/plant.model';
import { PlantService } from './services/plant.service';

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

    httpTesting.expectOne(`${environment.apiUrl}/plants`).flush([
      {
        id: '82b03dae-7750-4f10-8e30-4c521ebf16a0',
        name: 'Mi violeta',
        scientificName: 'Viola spp.',
        location: 'Balcón / Maceta',
        status: 'Sin diagnóstico',
        moisture: null,
        nextWatering: 'Sin planificar',
        category: 'Flores',
        image: 'a1b2c3.jpg',
        alt: 'Foto de Mi violeta',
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

  it('shows the next watering date as the number of days remaining', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWatering = [
      String(tomorrow.getDate()).padStart(2, '0'),
      String(tomorrow.getMonth() + 1).padStart(2, '0'),
      tomorrow.getFullYear(),
    ].join('/');
    let plants: PlantCatalogItem[] = [];

    service.getPlants().subscribe((result) => (plants = result));

    httpTesting.expectOne(`${environment.apiUrl}/plants`).flush([
      {
        id: '82b03dae-7750-4f10-8e30-4c521ebf16a0',
        name: 'Mi violeta',
        scientificName: 'Viola spp.',
        location: 'Balcón',
        status: 'Saludable',
        moisture: null,
        nextWatering,
        category: 'Flores',
        image: 'a1b2c3.jpg',
        alt: 'Foto de Mi violeta',
      },
    ]);

    expect(plants[0].nextWatering).toBe('En 1 día');
  });

  it('shows watering due within the next day in hours', () => {
    let plants: PlantCatalogItem[] = [];

    service.getPlants().subscribe((result) => (plants = result));

    httpTesting.expectOne(`${environment.apiUrl}/plants`).flush([
      {
        id: '82b03dae-7750-4f10-8e30-4c521ebf16a0',
        name: 'Mi violeta',
        scientificName: 'Viola spp.',
        location: 'Balcón',
        status: 'Saludable',
        moisture: null,
        nextWatering: 'En ~3 horas',
        category: 'Flores',
        image: 'a1b2c3.jpg',
        alt: 'Foto de Mi violeta',
      },
    ]);

    expect(plants[0].nextWatering).toBe('En 3 hs');
  });

  it('removes a plant from the catalog through the archive endpoint', () => {
    service.deletePlant('plant-1').subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-1`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });

  it('archives a plant from its sheet through the archive endpoint', () => {
    service.archivePlant('plant-1').subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/plant-1/archive`);
    expect(request.request.method).toBe('POST');
    request.flush(null);
  });

  it('sends saved plant details and the chosen image as multipart form data', () => {
    const ownerUserId = 'ec4ef4be-459d-4c44-b506-9e6037c32e6b';
    authStore.setSession(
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
      category: 'Flores',
      lifecycleStage: 'juvenile',
      environment: 'covered',
      potType: 'Maceta',
      acquiredAt: '2026-10-11',
      notes: 'Maceta azul',
      locationName: 'Balcón',
      imageFile: new File(['photo bytes'], 'violeta.jpg', { type: 'image/jpeg' }),
      identificationResult: {
        planta: 'Violeta',
        confianza: 'alta',
        advertencias: [],
        habito: 'Herbácea',
        diagnosticoVisual: 'Flores visibles.',
        fichaPlanta: {
          nombreCientifico: 'Viola spp.',
          tipoPlanta: 'Flores',
          demandaAgua: 'media',
          luzRecomendada: 'Sol parcial',
          sustratoRecomendado: 'Drenado',
          criterioRiego: 'Comprobar la humedad.',
        },
      },
    };

    service.createPlant(request).subscribe();
    const httpRequest = httpTesting.expectOne(`${environment.apiUrl}/plants`);
    expect(httpRequest.request.method).toBe('POST');
    expect(httpRequest.request.body).toBeInstanceOf(FormData);
    const form = httpRequest.request.body as FormData;
    expect(form.get('ownerUserId')).toBe(ownerUserId);
    expect(form.get('name')).toBe('Violeta del balcón');
    expect(form.get('commonName')).toBe('Pansy o Viola');
    expect(form.get('category')).toBe('Flores');
    expect(JSON.parse(form.get('identificationResult') as string)).toEqual(request.identificationResult);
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
      calendario: [],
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

  it('persists a seed through the backend and maps the returned sheet', () => {
    const request: CreateSeedRequest = {
      commonName: 'Tomate platense',
      scientificName: 'Solanum lycopersicum',
      locationId: '10000000-0000-0000-0000-000000000001',
      locationName: 'Almácigo cocina',
      environment: 'indoor',
      potType: 'Almácigo',
      acquiredAt: '2026-10-13',
      notes: 'Semillas de la temporada anterior',
      quantity: 4,
    };
    let created: SeedSheetData | undefined;

    service.createSeed(request).subscribe((seed) => (created = seed));

    const httpRequest = httpTesting.expectOne(`${environment.apiUrl}/plants/seeds`);
    expect(httpRequest.request.method).toBe('POST');
    expect(httpRequest.request.body).toEqual(request);
    httpRequest.flush({
      id: '32b03dae-7750-4f10-8e30-4c521ebf16a0',
      nombre: request.commonName,
      nombreCientifico: request.scientificName,
      imageUrl: '/plants/seedling.png',
      fechaSiembra: request.acquiredAt,
      ubicacion: request.locationName,
      diasEstimadosGerminacion: 14,
      regadaHoy: false,
      notas: request.notes,
      cantidad: request.quantity,
      environment: request.environment,
      potType: request.potType,
      calendario: [],
    });

    expect(created).toEqual({
      id: '32b03dae-7750-4f10-8e30-4c521ebf16a0',
      nombre: request.commonName,
      nombreCientifico: request.scientificName,
      imagenUrl: '/plants/seedling.png',
      calendario: [],
      fechaSiembra: request.acquiredAt,
      ubicacion: request.locationName,
      diasEstimadosGerminacion: 14,
      regadaHoy: false,
      notas: request.notes,
      cantidad: request.quantity,
      environment: request.environment,
      potType: request.potType,
    });
  });

  it('loads a saved plant detail and its photo without care recommendations', () => {
    const id = '82b03dae-7750-4f10-8e30-4c521ebf16a0';
    let registration: PlantRegistrationView | undefined;
    service.getPlantRegistration(id).subscribe((result) => (registration = result));

    httpTesting.expectOne(`${environment.apiUrl}/plants/${id}`).flush({
      id,
      nombre: 'Violeta del balcón',
      nombreCientifico: 'Viola spp.',
      imageUrl: 'a1b2c3.jpg',
      etiquetas: 'Viola spp. • Flores',
      descripcion: 'Planta del balcón',
      sensor: { conectado: false, idUnidad: null },
      estado: 'healthy',
      luz: { tipo: 'No especificada', detalle: 'Sin datos', porcentaje: 0 },
      humedad: { actual: null, rangoOptimo: 'Sin datos' },
      proximaFertilizacion: 'Sin planificar',
      recomendaciones: [],
      calendario: [],
    });

    expect(registration?.kind).toBe('plant');
    if (registration?.kind === 'plant') {
      expect(registration.data.nombre).toBe('Violeta del balcón');
      expect(registration.data.luz.tipo).toBe('No especificada');
      expect(registration.data.recomendaciones).toEqual([
        {
          title: 'Revisá el sustrato antes de regar',
          description: 'Todavía no hay una medición de humedad para esta planta.',
        },
        {
          title: 'Próximo cuidado registrado',
          description: 'No hay una fertilización programada para esta planta.',
        },
      ]);
      expect(registration.data.imagenUrl).toBe(`${environment.apiUrl}/plants/photos/a1b2c3.jpg`);
    }
  });

  it('loads a saved seed sheet from the shared detail endpoint', () => {
    const id = '32b03dae-7750-4f10-8e30-4c521ebf16a0';
    let registration: PlantRegistrationView | undefined;
    service.getPlantRegistration(id).subscribe((result) => (registration = result));

    httpTesting.expectOne(`${environment.apiUrl}/plants/${id}`).flush({
      id,
      nombre: 'Tomate platense',
      nombreCientifico: 'Solanum lycopersicum',
      imageUrl: 'b1b2c3.jpg',
      fechaSiembra: '2026-10-01',
      ubicacion: 'Almácigo',
      diasEstimadosGerminacion: 14,
      regadaHoy: false,
      notas: '',
      cantidad: 3,
      environment: 'indoor',
      potType: null,
    });

    expect(registration?.kind).toBe('seed');
    if (registration?.kind === 'seed') {
      expect(registration.data.imagenUrl).toBe(`${environment.apiUrl}/plants/photos/b1b2c3.jpg`);
      expect(registration.data.environment).toBe('indoor');
      expect(registration.data.potType).toBeUndefined();
    }
  });

  it('loads and maps a saved seedling sheet from the shared detail endpoint', () => {
    const id = '42b03dae-7750-4f10-8e30-4c521ebf16a0';
    let registration: PlantRegistrationView | undefined;
    service.getPlantRegistration(id).subscribe((result) => (registration = result));

    httpTesting.expectOne(`${environment.apiUrl}/plants/${id}`).flush({
      id,
      name: 'Tomate brotado',
      scientificName: 'Solanum lycopersicum',
      location: 'Almácigo',
      sproutDate: '2026-10-01',
      imageUrl: 'c1b2c3.jpg',
      moisture: 58,
      acclimationStage: 'true_leaves',
      desarrolloSeedling: {
        cotyledonsUnfolded: true,
        trueLeavesAppeared: true,
        stemHardened: false,
        daysUntilAcclimationComplete: 3,
        transplantedAt: null,
      },
      calendario: [],
    });

    expect(registration?.kind).toBe('seedling');
    if (registration?.kind === 'seedling') {
      expect(registration.data).toEqual({
        id,
        name: 'Tomate brotado',
        scientificName: 'Solanum lycopersicum',
        location: 'Almácigo',
        sproutDate: '2026-10-01',
        image: `${environment.apiUrl}/plants/photos/c1b2c3.jpg`,
        moisture: 58,
        acclimationStage: 'true_leaves',
        completedMilestones: ['cotyledons', 'true_leaves'],
        development: {
          cotyledonsUnfolded: true,
          trueLeavesAppeared: true,
          stemHardened: false,
          daysUntilAcclimationComplete: 3,
          transplantedAt: null,
        },
        calendario: [],
      });
    }
  });

  it('uploads a seedling photo as multipart form data and maps the updated sheet', () => {
    const id = '42b03dae-7750-4f10-8e30-4c521ebf16a0';
    const photo = new File(['photo bytes'], 'tomate.jpg', { type: 'image/jpeg' });
    let updated: SeedlingSheetData | undefined;

    service.uploadSeedlingPhoto(id, photo).subscribe((result) => (updated = result));

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/seeds/${id}/photos`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('photo')).toBe(photo);
    request.flush({
      id,
      name: 'Tomate brotado',
      scientificName: 'Solanum lycopersicum',
      location: 'Almácigo',
      sproutDate: '2026-10-01',
      imageUrl: 'seedling-photo.jpg',
      moisture: null,
      acclimationStage: 'cotyledons',
      desarrolloSeedling: {
        cotyledonsUnfolded: false,
        trueLeavesAppeared: false,
        stemHardened: false,
        daysUntilAcclimationComplete: 14,
        transplantedAt: null,
      },
      calendario: [],
    });

    expect(updated?.image).toBe(`${environment.apiUrl}/plants/photos/seedling-photo.jpg`);
  });

  it('persists completed seedling milestones', () => {
    const id = '42b03dae-7750-4f10-8e30-4c521ebf16a0';
    const completedMilestones = ['cotyledons', 'true_leaves'] as const;

    service.updateSeedlingProgress(id, [...completedMilestones]).subscribe();

    const firstMilestone = httpTesting.expectOne(
      `${environment.apiUrl}/plants/${id}/seedling-milestones/cotyledons`,
    );
    expect(firstMilestone.request.method).toBe('PUT');
    expect(firstMilestone.request.body).toEqual({ completed: true });
    firstMilestone.flush(null);

    const secondMilestone = httpTesting.expectOne(
      `${environment.apiUrl}/plants/${id}/seedling-milestones/true-leaves`,
    );
    expect(secondMilestone.request.method).toBe('PUT');
    expect(secondMilestone.request.body).toEqual({ completed: true });
    secondMilestone.flush(null);

    const thirdMilestone = httpTesting.expectOne(
      `${environment.apiUrl}/plants/${id}/seedling-milestones/hardened-stem`,
    );
    expect(thirdMilestone.request.method).toBe('PUT');
    expect(thirdMilestone.request.body).toEqual({ completed: false });
    thirdMilestone.flush(null);

    const sheetRequest = httpTesting.expectOne(`${environment.apiUrl}/plants/${id}`);
    expect(sheetRequest.request.method).toBe('GET');
    sheetRequest.flush({
      id,
      name: 'Tomate brotado',
      scientificName: 'Solanum lycopersicum',
      location: 'Almácigo',
      sproutDate: '2026-10-01',
      imageUrl: null,
      moisture: null,
      acclimationStage: 'true_leaves',
      desarrolloSeedling: {
        cotyledonsUnfolded: true,
        trueLeavesAppeared: true,
        stemHardened: false,
        daysUntilAcclimationComplete: 3,
        transplantedAt: null,
      },
      calendario: [],
    });
  });

  it('requests a seedling transplant', () => {
    const id = '42b03dae-7750-4f10-8e30-4c521ebf16a0';

    service.transplantSeedling(id).subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/${id}/transplant`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush(null);
  });

  it('confirms seed moisture with an empty watering request body', () => {
    const id = '32b03dae-7750-4f10-8e30-4c521ebf16a0';
    let confirmed = false;

    service.confirmSeedWatering(id).subscribe((result) => (confirmed = result));

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/${id}/watering`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeNull();
    request.flush(true);

    expect(confirmed).toBe(true);
  });

  it('records a watering task using the backend task id', () => {
    const plantId = '82b03dae-7750-4f10-8e30-4c521ebf16a0';
    const taskId = '72b03dae-7750-4f10-8e30-4c521ebf16a0';

    service.recordWatering(plantId, { taskId, watered: true }).subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/${plantId}/watering`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ taskId, watered: true });
    request.flush({ watered: true, taskId, taskStatus: 'completed', checkedAt: '2026-10-26T12:00:00Z' });
  });

  it('creates and completes diagnosis tasks through the backend endpoints', () => {
    const plantId = '82b03dae-7750-4f10-8e30-4c521ebf16a0';
    const taskId = '72b03dae-7750-4f10-8e30-4c521ebf16a0';
    const dueAt = '2026-10-27T12:00:00Z';

    service
      .createPlantTask(plantId, {
        actionType: 'diagnosis',
        title: 'Revisar hojas',
        instructions: 'Buscar señales de plagas',
        dueAt,
      })
      .subscribe();

    const createRequest = httpTesting.expectOne(`${environment.apiUrl}/plants/${plantId}/tasks`);
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual({
      actionType: 'diagnosis',
      title: 'Revisar hojas',
      instructions: 'Buscar señales de plagas',
      dueAt,
    });
    createRequest.flush({
      id: taskId,
      plantId,
      actionType: 'diagnosis',
      title: 'Revisar hojas',
      instructions: 'Buscar señales de plagas',
      status: 'pending',
      dueAt,
    });

    service.completeDiagnosisTask(plantId, taskId).subscribe();
    const completeRequest = httpTesting.expectOne(
      `${environment.apiUrl}/plants/${plantId}/tasks/${taskId}/complete`,
    );
    expect(completeRequest.request.method).toBe('POST');
    expect(completeRequest.request.body).toBeNull();
    completeRequest.flush({
      id: taskId,
      plantId,
      actionType: 'diagnosis',
      title: 'Revisar hojas',
      instructions: 'Buscar señales de plagas',
      status: 'completed',
      dueAt,
    });
  });

  it('converts a seed into a seedling through the existing backend endpoint', () => {
    const id = '32b03dae-7750-4f10-8e30-4c521ebf16a0';
    let converted: PlantCatalogItem | undefined;

    service.convertSeedToPlant(id).subscribe((result) => (converted = result));

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants/seeds/${id}/convert`);
    expect(request.request.method).toBe('POST');
    request.flush({
      id,
      name: 'Tomate brotado',
      scientificName: 'Solanum lycopersicum',
      location: 'Almácigo',
      status: 'Sin diagnóstico',
      moisture: null,
      nextWatering: 'Sin planificar',
      category: 'Vegetales',
      image: '/plants/seedling.png',
      alt: 'Tomate brotado',
    });

    expect(converted?.id).toBe(id);
  });

  it('serves the mocked Jazmín views for a persisted plant id', async () => {
    const persistedPlantId = '82b03dae-7750-4f10-8e30-4c521ebf16a0';
    const [timeline, plan] = await Promise.all([
      firstValueFrom(service.getPlantTimeline(persistedPlantId)),
      firstValueFrom(service.getEmergencyPlan(persistedPlantId)),
    ]);

    expect(timeline?.plant.name).toBe('Jazmín Chino');
    expect(timeline?.plant.backLink).toBe(`/ficha/${persistedPlantId}`);
    expect(plan?.plant.name).toBe('Jazmín Chino');
  });
});
