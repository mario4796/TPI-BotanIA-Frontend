import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, delay, map, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../auth/auth.store';
import {
  CreatePlantRequest,
  CreateSeedRequest,
  EmergencyPlanData,
  Plant,
  PlantCatalogItem,
  PlantCareTask,
  PlantHealthStatus,
  PlantRegistrationView,
  PlantSheetData,
  PlantTimelineData,
  ProvisionalPlantData,
  RescueStep,
  SeedSheetData,
  TimelineMilestoneData,
} from './plant.model';

interface MockPlantSpecies {
  commonName: string;
  scientificName: string;
  category: PlantCatalogItem['category'];
  imageUrl: string;
  description: string;
  light: { type: string; detail: string; percentage: number };
  idealMoisture: string;
  tags: string;
}

interface MockPlantRecord {
  plant: Plant;
  species: MockPlantSpecies;
  healthStatus: PlantHealthStatus;
  moisture: number | null;
  sensor: { connected: boolean; unitId?: string };
  tasks: PlantCareTask[];
  timeline: TimelineMilestoneData[];
  emergencyPlan?: EmergencyPlanData;
  legacyIds?: string[];
}

interface PlantSummaryResponse {
  id: string;
  name: string;
  speciesCommonName: string | null;
  speciesScientificName: string | null;
  speciesCategory: string | null;
  locationName: string | null;
  potType: string | null;
  photoStorageKey: string | null;
}

interface PlantDetailResponse {
  id: string;
  ownerUserId: string;
  name: string;
  lifecycleStage: string;
  environment: string | null;
  potType: string | null;
  potVolumeLiters: number | null;
  acquiredAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  speciesId: string | null;
  locationId: string | null;
  locationName: string | null;
  speciesCommonName: string | null;
  speciesScientificName: string | null;
  speciesCategory: string | null;
  speciesDescription: string | null;
  photos: { storageKey: string; kind: string; altText: string | null }[];
}

const RESPONSE_DELAY_MS = 350;
const MOCK_OWNER_ID = 'user-demo';

@Injectable({
  providedIn: 'root',
})
export class PlantService {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly plantsEndpoint = `${environment.apiUrl}/plants`;
  private readonly plantSummariesEndpoint = `${this.plantsEndpoint}/summaries`;
  private readonly seedsApiUrl = `${environment.apiUrl}/plants/seeds`;
  private readonly mockedPlants: MockPlantRecord[] = this.createInitialPlants();
  private readonly mockedSeeds = new Map<string, SeedSheetData>([
    [
      'tomate-platense',
      {
        id: 'tomate-platense',
        nombre: 'Tomate Platense',
        nombreCientifico: 'Solanum lycopersicum',
        imagenUrl: '/plants/seedling.png',
        fechaSiembra: '2026-09-29',
        ubicacion: 'Almácigo Cocina',
        diasEstimadosGerminacion: 14,
        regadaHoy: false,
        notas: 'Semillas orgánicas guardadas de la temporada anterior.',
        cantidad: 1,
        environment: 'indoor',
        potType: 'Almácigo',
      },
    ],
  ]);

  getPlants(): Observable<PlantCatalogItem[]> {
    return this.http
      .get<PlantSummaryResponse[]>(this.plantSummariesEndpoint, { params: this.ownerParams() })
      .pipe(map((plants) => plants.map((plant) => this.toPersistedCatalogItem(plant))));
  }

  getPlantById(id: string): Observable<Plant | undefined> {
    const plant = this.findPlantRecord(id)?.plant;
    return of(plant).pipe(delay(RESPONSE_DELAY_MS));
  }

  getSeedById(id: string): Observable<SeedSheetData | undefined> {
    const seed = this.findSeed(id);
    return of(seed ? { ...seed } : undefined).pipe(delay(RESPONSE_DELAY_MS));
  }

  getPlantRegistration(id: string): Observable<PlantRegistrationView | undefined> {
    if (this.isGuid(id)) {
      return this.http
        .get<PlantDetailResponse>(`${this.plantsEndpoint}/${id}`, {
          params: this.ownerParams(),
        })
        .pipe(
          map((plant) => ({ kind: 'plant' as const, data: this.toPersistedPlantSheet(plant) })),
          catchError((error: unknown) => {
            if (error instanceof HttpErrorResponse && error.status === 404) {
              return of(undefined);
            }
            return throwError(() => error);
          }),
        );
    }

    const plant = this.findPlantRecord(id);
    if (plant) {
      const registration: PlantRegistrationView = {
        kind: 'plant',
        data: this.toPlantSheet(plant),
      };
      return of(registration).pipe(delay(RESPONSE_DELAY_MS));
    }

    const seed = this.findSeed(id);
    const registration: PlantRegistrationView | undefined = seed
      ? { kind: 'seed', data: { ...seed } }
      : undefined;
    return of(registration).pipe(delay(RESPONSE_DELAY_MS));
  }

  getProvisionalPlant(query: string): Observable<ProvisionalPlantData | undefined> {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const record = this.mockedPlants.find(
      (item) =>
        item.plant.id.toLocaleLowerCase() === normalizedQuery ||
        item.plant.name.toLocaleLowerCase() === normalizedQuery ||
        item.species.commonName.toLocaleLowerCase() === normalizedQuery ||
        item.species.scientificName.toLocaleLowerCase() === normalizedQuery,
    );

    if (!record) {
      return of(undefined).pipe(delay(RESPONSE_DELAY_MS));
    }

    return of({
      commonName: record.species.commonName,
      scientificName: record.species.scientificName,
      imageUrl: record.species.imageUrl,
      typeLabel: record.species.category,
      waterDemand: 'Consultar humedad antes de regar',
      confidenceLabel: 'Identificación de referencia (demo)',
      lightAdvice: record.species.light.detail,
      substrateAdvice: 'Elegí un sustrato adecuado para la especie y con buen drenaje.',
      wateringAdvice: 'Comprobá la humedad del sustrato antes de definir el próximo riego.',
      warnings: [
        'Los cuidados mostrados son orientativos y deben ajustarse al entorno de la planta.',
        'La identificación no reemplaza la revisión de una persona.',
      ],
    }).pipe(delay(RESPONSE_DELAY_MS));
  }

  identifyPlantFromPhoto(_fileName: string): Observable<ProvisionalPlantData | undefined> {
    return this.getProvisionalPlant('monstera');
  }

  getPlantTimeline(id: string): Observable<PlantTimelineData | undefined> {
    const record = this.findPlantRecord(id);
    if (!record) {
      return of(undefined).pipe(delay(RESPONSE_DELAY_MS));
    }

    const plant = record.plant;
    return of({
      plant: {
        name: plant.name,
        scientificName: record.species.scientificName,
        photo: record.species.imageUrl,
        photoAlt: `${plant.name} en su ubicación ${plant.locationName ?? 'registrada'}`,
        caseLabel: 'HISTORIAL',
        location: plant.locationName ?? 'Ubicación sin definir',
        backLink: `/ficha/${plant.id}`,
      },
      milestones: record.timeline.map((item) => this.cloneMilestone(item)),
    }).pipe(delay(RESPONSE_DELAY_MS));
  }

  getEmergencyPlan(id: string): Observable<EmergencyPlanData | undefined> {
    const plan = this.findPlantRecord(id)?.emergencyPlan;
    return of(plan ? this.cloneEmergencyPlan(plan) : undefined).pipe(delay(RESPONSE_DELAY_MS));
  }

  addObservation(plantId: string, milestoneId: string, text: string): Observable<boolean> {
    const record = this.findPlantRecord(plantId);
    const milestone = record?.timeline.find((item) => item.id === milestoneId);
    const observation = text.trim();
    if (!milestone || !observation) {
      return of(false).pipe(delay(RESPONSE_DELAY_MS));
    }

    milestone.observations.push({
      id: `obs-${crypto.randomUUID()}`,
      author: 'Julián',
      timeLabel: this.nowLabel(),
      text: observation,
    });
    return of(true).pipe(delay(RESPONSE_DELAY_MS));
  }

  createPlant(request: CreatePlantRequest): Observable<Plant> {
    const formData = new FormData();
    const fields: Record<string, string | number | undefined> = {
      ownerUserId: this.authStore.currentUser()?.id,
      name: request.name,
      commonName: request.commonName,
      scientificName: request.scientificName,
      category: request.category ?? this.catalogCategory(null, request.commonName),
      lifecycleStage: request.lifecycleStage,
      environment: request.environment,
      potType: request.potType,
      potVolumeLiters: request.potVolumeLiters,
      acquiredAt: request.acquiredAt,
      notes: request.notes,
      locationName: request.locationName,
    };
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        formData.append(key, String(value));
      }
    }
    if (request.imageFile) {
      formData.append('photo', request.imageFile);
    }

    return this.http.post<PlantDetailResponse>(this.plantsEndpoint, formData).pipe(
      map((response) => ({
        id: response.id,
        ownerUserId: response.ownerUserId,
        speciesId: response.speciesId ?? undefined,
        locationId: response.locationId ?? undefined,
        locationName: response.locationName ?? undefined,
        name: response.name,
        lifecycleStage: response.lifecycleStage as Plant['lifecycleStage'],
        environment: response.environment as Plant['environment'],
        potType: response.potType ?? undefined,
        potVolumeLiters: response.potVolumeLiters ?? undefined,
        acquiredAt: response.acquiredAt ?? undefined,
        notes: response.notes ?? undefined,
        createdAt: response.createdAt,
        updatedAt: response.updatedAt,
      })),
    );
  }

  createSeed(request: CreateSeedRequest): Observable<SeedSheetData> {
    const id = crypto.randomUUID();
    const seed: SeedSheetData = {
      id,
      nombre: request.commonName,
      nombreCientifico: request.scientificName,
      imagenUrl: request.imageUrl ?? '/plants/seedling.png',
      fechaSiembra: request.acquiredAt ?? new Date().toISOString().slice(0, 10),
      ubicacion: request.locationName,
      diasEstimadosGerminacion: 14,
      regadaHoy: false,
      notas: request.notes ?? '',
      cantidad: request.quantity,
      environment: request.environment,
      potType: request.potType,
    };
    this.mockedSeeds.set(id, seed);
    return of({ ...seed }).pipe(delay(RESPONSE_DELAY_MS));
  }

  confirmSeedWatering(id: string): Observable<boolean> {
    const seed = this.findSeed(id);
    if (!seed) {
      return of(false).pipe(delay(RESPONSE_DELAY_MS));
    }
    seed.regadaHoy = true;
    return of(true).pipe(delay(RESPONSE_DELAY_MS));
  }

  convertSeedToPlant(id: string): Observable<Plant> {
    const seed = this.findSeed(id);
    return this.http
      .post<Plant>(`${this.seedsApiUrl}/${encodeURIComponent(id)}/convert`, null)
      .pipe(
        tap((plant) => {
          if (seed) {
            this.cacheConvertedSeed(seed, plant);
          }
        }),
      );
  }

  private createInitialPlants(): MockPlantRecord[] {
    const jazmin = this.createRecord({
      id: 'jazmin-chino',
      oldIds: ['3', '123e4567-e89b-12d3-a456-426614174000'],
      name: 'Jazmín Chino',
      commonName: 'Jazmín chino',
      scientificName: 'Jasminum polyanthum',
      category: 'Flores',
      imageUrl: '/plants/jazmin-chino.jpg',
      environment: 'outdoor',
      location: 'Living ventana · En maceta',
      status: 'Crítico',
      moisture: 12,
      idealMoisture: '50% - 65%',
      light: { type: 'Filtrada / Directa', detail: 'Mínimo 4-6h de luz brillante', percentage: 80 },
      sensor: { connected: true, unitId: '#04' },
      tasks: [
        {
          id: 'jazmin-task-water',
          title: 'Riego de recuperación moderado',
          type: 'watering',
          daysFromNow: 0,
        },
        {
          id: 'jazmin-task-inspection',
          title: 'Revisar evolución de hojas y flores',
          type: 'inspection',
          daysFromNow: 2,
        },
        { id: 'jazmin-task-prune', title: 'Retirar flores secas', type: 'pruning', daysFromNow: 4 },
      ],
    });
    jazmin.timeline = this.createJazminTimeline();
    jazmin.emergencyPlan = this.createJazminEmergencyPlan();

    return [
      jazmin,
      this.createRecord({
        id: 'monstera',
        oldIds: ['1', '987fcdeb-51a2-43d7-9012-426614174111'],
        name: 'Monstera',
        commonName: 'Monstera deliciosa',
        scientificName: 'Monstera deliciosa',
        category: 'Vegetales',
        imageUrl: '/plants/plant-monstera.jpg',
        environment: 'indoor',
        location: 'Living / Luz indirecta',
        status: 'Saludable',
        moisture: 58,
        idealMoisture: '45% - 65%',
        light: { type: 'Luz indirecta', detail: 'Luz brillante sin sol directo', percentage: 70 },
        tasks: [
          {
            id: 'monstera-task-water',
            title: 'Revisar humedad del sustrato',
            type: 'watering',
            daysFromNow: 3,
          },
        ],
      }),
      this.createRecord({
        id: 'albahaca',
        oldIds: ['2'],
        name: 'Albahaca Dulce',
        commonName: 'Albahaca dulce',
        scientificName: 'Ocimum basilicum',
        category: 'Aromáticas',
        imageUrl: '/plants/Albahaca%20Dulce.jpg',
        environment: 'outdoor',
        location: 'Huerto / Maceta',
        status: 'Atender',
        moisture: 28,
        idealMoisture: '50% - 65%',
        light: { type: 'Sol directo', detail: '6-8h de sol pleno', percentage: 90 },
        tasks: [
          {
            id: 'albahaca-task-water',
            title: 'Revisar riego; sustrato seco',
            type: 'watering',
            daysFromNow: 0,
          },
          {
            id: 'albahaca-task-prune',
            title: 'Poda de hojas superiores',
            type: 'pruning',
            daysFromNow: 2,
          },
        ],
      }),
      this.createRecord({
        id: 'suculenta',
        name: 'Suculenta',
        commonName: 'Echeveria',
        scientificName: 'Echeveria elegans',
        category: 'Suculentas',
        imageUrl: '/plants/suculenta.png',
        environment: 'outdoor',
        location: 'Balcón / Maceta',
        status: 'Atender',
        moisture: 42,
        idealMoisture: '20% - 35%',
        light: { type: 'Sol parcial', detail: 'Evitar el sol fuerte del mediodía', percentage: 60 },
        sensor: { connected: true, unitId: '#12' },
        tasks: [
          {
            id: 'suculenta-task-drainage',
            title: 'Control de drenaje de maceta',
            type: 'inspection',
            daysFromNow: 1,
          },
          {
            id: 'suculenta-task-water',
            title: 'Evitar riego hasta revisar sustrato',
            type: 'watering',
            daysFromNow: 5,
          },
        ],
      }),
      this.createRecord({
        id: 'menta',
        name: 'Menta',
        commonName: 'Menta',
        scientificName: 'Mentha spicata',
        category: 'Aromáticas',
        imageUrl: '/plants/Menta.jpg',
        environment: 'indoor',
        location: 'Huerto / Maceta',
        status: 'Saludable',
        moisture: 81,
        idealMoisture: '60% - 80%',
        light: { type: 'Luz brillante', detail: 'Sol suave de mañana', percentage: 65 },
        tasks: [
          {
            id: 'menta-task-water',
            title: 'Comprobar humedad antes de regar',
            type: 'watering',
            daysFromNow: 1,
          },
        ],
      }),
      this.createRecord({
        id: 'margaritas',
        name: 'Margaritas',
        commonName: 'Margarita',
        scientificName: 'Leucanthemum vulgare',
        category: 'Flores',
        imageUrl: '/plants/Margaritas.jpg',
        environment: 'outdoor',
        location: 'Jardín exterior',
        status: 'Saludable',
        moisture: 38,
        idealMoisture: '35% - 55%',
        light: { type: 'Sol directo', detail: 'Varias horas de sol al día', percentage: 85 },
        tasks: [
          {
            id: 'margaritas-task-water',
            title: 'Riego de mantenimiento',
            type: 'watering',
            daysFromNow: 1,
          },
        ],
      }),
      this.createRecord({
        id: 'orquidea',
        name: 'Orquídea',
        commonName: 'Orquídea mariposa',
        scientificName: 'Phalaenopsis',
        category: 'Flores',
        imageUrl: '/plants/Orqu%C3%ADdea.jpg',
        environment: 'indoor',
        location: 'Living / Luz indirecta',
        status: 'Saludable',
        moisture: 55,
        idealMoisture: '40% - 60%',
        light: { type: 'Luz indirecta', detail: 'Evitar el sol directo intenso', percentage: 55 },
        tasks: [
          {
            id: 'orquidea-task-water',
            title: 'Revisar raíces y humedad',
            type: 'watering',
            daysFromNow: 2,
          },
        ],
      }),
      this.createRecord({
        id: 'lengua-de-suegra',
        name: 'Lengua de suegra',
        commonName: 'Lengua de suegra',
        scientificName: 'Dracaena trifasciata',
        category: 'Suculentas',
        imageUrl: '/plants/Lengua%20de%20suegra.jpg',
        environment: 'indoor',
        location: 'Balcón / Maceta',
        status: 'Saludable',
        moisture: 62,
        idealMoisture: '25% - 45%',
        light: {
          type: 'Luz indirecta',
          detail: 'Tolera distintas intensidades de luz',
          percentage: 55,
        },
        tasks: [
          {
            id: 'lengua-task-water',
            title: 'Revisar sustrato antes de regar',
            type: 'watering',
            daysFromNow: 6,
          },
        ],
      }),
      this.createRecord({
        id: 'rosas',
        name: 'Rosas',
        commonName: 'Rosal',
        scientificName: 'Rosa × hybrida',
        category: 'Flores',
        imageUrl: '/plants/Rosas.jpg',
        environment: 'outdoor',
        location: 'Jardín exterior',
        status: 'Saludable',
        moisture: 22,
        idealMoisture: '25% - 45%',
        light: { type: 'Sol directo', detail: 'Al menos 6h de luz solar', percentage: 95 },
        tasks: [
          {
            id: 'rosas-task-water',
            title: 'Próximo riego según humedad del suelo',
            type: 'watering',
            daysFromNow: 6,
          },
        ],
      }),
      this.createRecord({
        id: 'aloe-vera',
        name: 'Aloe Vera',
        commonName: 'Aloe vera',
        scientificName: 'Aloe vera',
        category: 'Suculentas',
        imageUrl: '/plants/Aloe%20Vera.jpg',
        environment: 'indoor',
        location: 'Maceta interior',
        status: 'Atender',
        moisture: 40,
        idealMoisture: '20% - 35%',
        light: {
          type: 'Luz brillante',
          detail: 'Sol suave o luz indirecta intensa',
          percentage: 70,
        },
        tasks: [
          {
            id: 'aloe-task-water',
            title: 'Revisar que el sustrato esté seco',
            type: 'watering',
            daysFromNow: 4,
          },
        ],
      }),
    ];
  }

  private createRecord(data: {
    id: string;
    oldIds?: string[];
    name: string;
    commonName: string;
    scientificName: string;
    category: PlantCatalogItem['category'];
    imageUrl: string;
    environment: Plant['environment'];
    location: string;
    status: PlantHealthStatus;
    moisture: number | null;
    idealMoisture: string;
    light: MockPlantSpecies['light'];
    sensor?: MockPlantRecord['sensor'];
    tasks: { id: string; title: string; type: PlantCareTask['type']; daysFromNow: number }[];
  }): MockPlantRecord {
    const now = new Date().toISOString();
    const plant: Plant = {
      id: data.id,
      ownerUserId: MOCK_OWNER_ID,
      speciesId: data.id,
      name: data.name,
      lifecycleStage: 'mature',
      environment: data.environment,
      potType: 'Maceta',
      locationName: data.location,
      acquiredAt: now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
    };
    const tasks: PlantCareTask[] = data.tasks.map((task) => ({
      id: task.id,
      plantId: data.id,
      title: task.title,
      type: task.type,
      scheduledAt: this.dateFromNow(task.daysFromNow),
      status: 'pending',
    }));

    return {
      plant,
      species: {
        commonName: data.commonName,
        scientificName: data.scientificName,
        category: data.category,
        imageUrl: data.imageUrl,
        description: this.descriptionFor(data.commonName),
        light: data.light,
        idealMoisture: data.idealMoisture,
        tags: `${data.scientificName} • ${data.category} • ${this.environmentLabel(data.environment)}`,
      },
      healthStatus: data.status,
      moisture: data.moisture,
      sensor: data.sensor ?? { connected: false },
      tasks,
      timeline: [],
      legacyIds: data.oldIds,
    };
  }

  private toCatalogItem(record: MockPlantRecord): PlantCatalogItem {
    const nextTask = record.tasks
      .filter((task) => task.status === 'pending')
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0];

    return {
      id: record.plant.id,
      name: record.plant.name,
      scientificName: record.species.scientificName,
      location: record.plant.locationName ?? 'Ubicación sin definir',
      status: record.healthStatus,
      moisture: record.moisture,
      nextWatering: nextTask ? this.relativeDateLabel(nextTask.scheduledAt) : 'Sin tareas próximas',
      category: record.species.category,
      image: record.species.imageUrl,
      alt: `${record.species.commonName} en su ubicación`,
    };
  }

  private toPlantSheet(record: MockPlantRecord): PlantSheetData {
    const fertilizerTask = record.tasks.find((task) => task.type === 'fertilizing');
    const statusColor: Record<PlantHealthStatus, string> = {
      Saludable: 'lime',
      Atender: 'amber',
      Crítico: 'alert',
      'Sin diagnóstico': 'white',
    };

    return {
      id: record.plant.id,
      nombre: record.plant.name,
      nombreCientifico: record.species.scientificName,
      imagenUrl: record.species.imageUrl,
      etiquetas: record.species.tags,
      descripcion: record.species.description,
      sensor: {
        conectado: record.sensor.connected,
        idUnidad: record.sensor.unitId,
      },
      diagnostico: {
        estado: record.healthStatus,
        colorTema: statusColor[record.healthStatus],
      },
      luz: {
        tipo: record.species.light.type,
        detalle: record.species.light.detail,
        porcentaje: record.species.light.percentage,
      },
      humedad: {
        actual: record.moisture,
        rangoOptimo: record.species.idealMoisture,
      },
      proximaFertilizacion: fertilizerTask
        ? this.longDateLabel(fertilizerTask.scheduledAt)
        : 'Sin fecha programada',
      recomendaciones: [
        {
          title: 'Revisá el sustrato antes de regar',
          description:
            record.moisture === null
              ? 'Todavía no hay una medición de humedad para esta planta.'
              : `La medición simulada es ${record.moisture}%. Contrastala con el estado real del sustrato antes de actuar.`,
        },
        {
          title: 'Próximo cuidado registrado',
          description: fertilizerTask
            ? `Fertilización prevista para el ${this.longDateLabel(fertilizerTask.scheduledAt)}.`
            : 'No hay una fertilización programada para esta planta.',
        },
      ],
      calendario: record.tasks.map((task) => ({
        id: task.id,
        dia: this.weekdayLabel(task.scheduledAt),
        tarea: task.title,
        colorTexto: this.taskColor(task),
        esHoy: this.isToday(task.scheduledAt),
      })),
    };
  }

  private cacheConvertedSeed(seed: SeedSheetData, plant: Plant): void {
    const category = seed.nombreCientifico.toLocaleLowerCase().includes('lycopersicum')
      ? 'Vegetales'
      : this.categoryFor(seed.nombre);

    this.mockedPlants.unshift({
      plant,
      species: {
        commonName: seed.nombre,
        scientificName: seed.nombreCientifico,
        category,
        imageUrl: seed.imagenUrl,
        description: `${seed.nombre} registrada al confirmar su brote. Los cuidados son orientativos.`,
        light: {
          type: seed.environment === 'outdoor' ? 'Exterior' : 'Luz indirecta',
          detail: 'Ajustá la exposición según la respuesta de la planta.',
          percentage: 50,
        },
        idealMoisture: 'Sin datos',
        tags: `${seed.nombreCientifico} • ${category}`,
      },
      healthStatus: 'Sin diagnóstico',
      moisture: null,
      sensor: { connected: false },
      tasks: [],
      timeline: [],
    });
    this.mockedSeeds.delete(seed.id);
  }

  private findPlantRecord(id: string): MockPlantRecord | undefined {
    const normalizedId = id.trim().toLocaleLowerCase();
    return this.mockedPlants.find(
      (record) =>
        record.plant.id.toLocaleLowerCase() === normalizedId ||
        record.plant.name.toLocaleLowerCase() === normalizedId ||
        record.species.commonName.toLocaleLowerCase() === normalizedId ||
        record.legacyIds?.some((legacyId) => legacyId.toLocaleLowerCase() === normalizedId),
    );
  }

  private findSeed(id: string): SeedSheetData | undefined {
    const normalizedId = id.trim().toLocaleLowerCase();
    return [...this.mockedSeeds.values()].find(
      (seed) =>
        seed.id.toLocaleLowerCase() === normalizedId ||
        seed.nombre.toLocaleLowerCase() === normalizedId ||
        (normalizedId === '4' && seed.id === 'tomate-platense'),
    );
  }

  private createJazminTimeline(): TimelineMilestoneData[] {
    return [
      {
        id: 'hoy-critico',
        status: 'critical',
        title: 'Crítico (Marchita)',
        dateLabel: 'HOY',
        time: '08:20 AM',
        source: 'Alerta Automática',
        actionBadge: '1 Acción de rescate',
        description:
          'Marchitez foliar y desecación en botones florales. El sustrato se encuentra muy seco tras exposición solar directa.',
        protocol: {
          title: 'Protocolo de recuperación',
          body: 'Rehidratá de forma gradual, dejá escurrir el exceso y reubicá la planta en un sitio luminoso sin sol directo.',
        },
        observations: [
          {
            id: 'obs-1',
            author: 'Julián',
            timeLabel: 'Hoy, 08:35 AM',
            text: 'Detecté hojas marchitas y tierra seca; inicié el protocolo de recuperación.',
          },
        ],
        helpfulYes: 14,
        helpfulNo: 0,
        telemetry: { humidity: 12, lux: 2800, temperature: 24 },
        hasPhoto: false,
        observationPlaceholder: 'Registrar observación sobre este estado crítico...',
      },
      {
        id: 'ayer-atencion',
        status: 'attention',
        title: 'Atención (Humedad descendente)',
        dateLabel: 'Ayer · 8 Oct 2026',
        time: '17:15 PM',
        source: 'Alerta Automática',
        actionBadge: '1 Alerta preventiva',
        description:
          'La humedad del sustrato descendió durante los últimos días. Conviene revisar el riego y atenuar el sol directo.',
        protocol: {
          title: 'Alerta preventiva',
          body: 'Comprobá la humedad del sustrato antes de regar y volvé a medir luego del cuidado.',
        },
        observations: [],
        helpfulYes: 6,
        helpfulNo: 1,
        telemetry: { humidity: 22, lux: 3100, temperature: 26 },
        hasPhoto: false,
        observationPlaceholder: 'Registrar observación sobre este descenso de humedad...',
      },
      {
        id: 'registro-saludable',
        status: 'healthy',
        title: 'Saludable (Floración activa)',
        dateLabel: '23 Sep 2026',
        time: '10:00 AM',
        source: 'Registro inicial',
        extraBadge: 'Óptimo',
        description:
          'Alta de la ficha con floración activa y buen estado general. Se registró la ubicación junto a una ventana.',
        observations: [
          {
            id: 'obs-0',
            author: 'Julián',
            timeLabel: '23 Sep 2026, 10:12 AM',
            text: 'Registré el jazmín con botones florales y maceta de barro.',
          },
        ],
        helpfulYes: 9,
        helpfulNo: 0,
        telemetry: { humidity: 54, lux: 1800, temperature: 22 },
        hasPhoto: true,
        photoUrl: '/plants/jazmin-chino.jpg',
        photoCaption: 'Foto de alta · 23 Sep 2026 · Floración activa',
        observationPlaceholder: 'Registrar observación sobre este estado saludable...',
      },
    ];
  }

  private createJazminEmergencyPlan(): EmergencyPlanData {
    const steps: RescueStep[] = [
      {
        id: 'inmersion',
        number: '1',
        category: 'URGENTE',
        tone: 'urgent',
        icon: 'water_full',
        title: 'Rehidratación gradual',
        body: [
          { text: 'Regá de a poco y esperá a que el sustrato absorba el agua; evitá ' },
          { text: 'dejar la maceta encharcada', emph: true },
          { text: '.' },
        ],
        tip: 'Dejá escurrir el exceso antes de volver a apoyarla.',
      },
      {
        id: 'reubicacion',
        number: '2',
        category: 'AMBIENTE',
        tone: 'neutral',
        icon: 'partly_cloudy_day',
        title: 'Reubicación a sombra luminosa',
        body: [
          { text: 'Alejá la planta del ' },
          { text: 'sol directo', emph: true },
          { text: ' y buscá un lugar con claridad difusa.' },
        ],
        tip: 'Evitá corrientes de aire caliente o calefacción.',
      },
      {
        id: 'poda',
        number: '3',
        category: 'PODA',
        tone: 'neutral',
        icon: 'content_cut',
        title: 'Retiro de partes secas',
        body: [
          { text: 'Usá tijera limpia para retirar flores y hojas totalmente secas; ' },
          { text: 'conservá los brotes verdes', emph: true },
          { text: '.' },
        ],
        tip: 'No podes hojas que todavía estén verdes.',
      },
      {
        id: 'seguimiento',
        number: '4',
        category: 'SEGUIMIENTO',
        tone: 'care',
        icon: 'eco',
        title: 'Revisión del estado',
        body: [
          { text: 'Observá la planta y el sustrato durante los próximos días antes de ' },
          { text: 'repetir el riego', emph: true },
          { text: '.' },
        ],
        tip: 'Ajustá el cuidado según cómo responda la planta.',
      },
    ];

    return {
      plantId: 'jazmin-chino',
      plant: {
        name: 'Jazmín Chino',
        scientificName: 'Jasminum polyanthum',
        photo: '/plants/jazmin-chino.jpg',
        status: 'Crítico',
        diagnosis: 'Falta de agua + exposición solar excesiva',
        recovery: 85,
        humidity: 12,
        humidityIdeal: '50–65%',
        lightNote: 'Exceso de sol',
        lightNoteDesc: 'Ubicación directa dañina',
        foliar: 'Marchita',
        foliarNote: 'Flores y hojas secas',
      },
      steps,
    };
  }

  private cloneMilestone(item: TimelineMilestoneData): TimelineMilestoneData {
    return {
      ...item,
      protocol: item.protocol ? { ...item.protocol } : undefined,
      observations: item.observations.map((observation) => ({ ...observation })),
      telemetry: { ...item.telemetry },
    };
  }

  private cloneEmergencyPlan(plan: EmergencyPlanData): EmergencyPlanData {
    return {
      plantId: plan.plantId,
      plant: { ...plan.plant },
      steps: plan.steps.map((step) => ({
        ...step,
        body: step.body.map((part) => ({ ...part })),
      })),
    };
  }

  private descriptionFor(name: string): string {
    const descriptions: Record<string, string> = {
      'Jazmín chino':
        'El jazmín chino necesita buena iluminación y un sustrato con drenaje. Revisá la humedad antes de regar.',
      'Albahaca dulce':
        'La albahaca prefiere buena luz y riego regular, evitando que el sustrato quede encharcado.',
      Echeveria:
        'La echeveria almacena agua en sus hojas; el exceso de riego es uno de sus principales riesgos.',
      'Monstera deliciosa':
        'La monstera prefiere luz indirecta y riegos cuando la superficie del sustrato comienza a secarse.',
    };
    return (
      descriptions[name] ??
      `${name} registrada en tu colección. Revisá sus condiciones de luz y humedad.`
    );
  }

  private categoryFor(name: string): PlantCatalogItem['category'] {
    const record = this.mockedPlants.find(
      (plant) => plant.species.commonName.toLocaleLowerCase() === name.toLocaleLowerCase(),
    );
    return record?.species.category ?? 'Otras';
  }

  private toPersistedCatalogItem(plant: PlantSummaryResponse): PlantCatalogItem {
    const commonName = plant.speciesCommonName ?? plant.name;
    return {
      id: plant.id,
      name: plant.name,
      scientificName: plant.speciesScientificName ?? 'Sin identificar',
      location:
        [plant.locationName, plant.potType].filter(Boolean).join(' / ') || 'Ubicación sin definir',
      status: 'Sin diagnóstico',
      moisture: null,
      nextWatering: 'Sin planificar',
      category: this.catalogCategory(plant.speciesCategory, commonName),
      image: plant.photoStorageKey
        ? `${this.plantsEndpoint}/photos/${encodeURIComponent(plant.photoStorageKey)}`
        : '/plants/potted-plant.png',
      alt: `Foto de ${plant.name}`,
    };
  }

  private ownerParams(): HttpParams {
    const userId = this.authStore.currentUser()?.id;
    return userId ? new HttpParams().set('userId', userId) : new HttpParams();
  }

  private toPersistedPlantSheet(plant: PlantDetailResponse): PlantSheetData {
    const profilePhoto = plant.photos.find((photo) => photo.kind === 'profile') ?? plant.photos[0];

    return {
      id: plant.id,
      nombre: plant.name,
      nombreCientifico: plant.speciesScientificName ?? 'Nombre científico no disponible',
      imagenUrl: profilePhoto
        ? `${this.plantsEndpoint}/photos/${encodeURIComponent(profilePhoto.storageKey)}`
        : '/plants/potted-plant.png',
      etiquetas: [plant.speciesCommonName, plant.environment, plant.potType]
        .filter(Boolean)
        .join(' · '),
      descripcion: plant.speciesDescription ?? 'Ficha guardada en tu jardín.',
      sensor: { conectado: false },
      diagnostico: { estado: 'Sin diagnóstico', colorTema: 'white' },
      luz: {
        tipo: 'No especificada',
        detalle: 'Sin recomendación de luz.',
        porcentaje: 0,
      },
      humedad: { actual: null, rangoOptimo: 'Sin datos' },
      proximaFertilizacion: 'Sin planificar',
      recomendaciones: [],
      calendario: [],
    };
  }

  private isGuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
  }

  private catalogCategory(category: string | null, name: string): PlantCatalogItem['category'] {
    const normalized = `${category ?? ''} ${name}`.toLocaleLowerCase();
    if (/arom[aá]tic|menta|albahaca|romero|tomillo|or[eé]gano|salvia/.test(normalized)) {
      return 'Aromáticas';
    }
    if (/suculent|cactus|aloe|echeveria/.test(normalized)) {
      return 'Suculentas';
    }
    if (/flor|pansy|viola|jazm[ií]n|margarita|rosa/.test(normalized)) {
      return 'Flores';
    }
    if (/vegetal|hortaliza|tomate|lechuga|pimiento/.test(normalized)) {
      return 'Vegetales';
    }
    return 'Otras';
  }

  private taskColor(task: PlantCareTask): string {
    if (task.status === 'completed') {
      return 'text-lime';
    }
    if (task.type === 'watering' && this.isToday(task.scheduledAt)) {
      return 'text-alert';
    }
    if (task.type === 'watering') {
      return 'text-amber';
    }
    return 'text-muted';
  }

  private dateFromNow(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(9, 0, 0, 0);
    return date.toISOString();
  }

  private isToday(value: string): boolean {
    return new Date(value).toDateString() === new Date().toDateString();
  }

  private weekdayLabel(value: string): string {
    const label = new Intl.DateTimeFormat('es-AR', { weekday: 'long' }).format(new Date(value));
    return label.charAt(0).toLocaleUpperCase() + label.slice(1);
  }

  private relativeDateLabel(value: string): string {
    const target = new Date(value);
    const now = new Date();
    const days = Math.round(
      (new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime() -
        new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
        86_400_000,
    );
    if (days < 0) {
      return 'Pendiente';
    }
    if (days === 0) {
      return 'Hoy';
    }
    if (days === 1) {
      return 'Mañana';
    }
    return `En ${days} días`;
  }

  private longDateLabel(value: string): string {
    return new Intl.DateTimeFormat('es-AR', {
      day: 'numeric',
      month: 'long',
    }).format(new Date(value));
  }

  private environmentLabel(environment: Plant['environment']): string {
    const labels: Record<NonNullable<Plant['environment']>, string> = {
      indoor: 'Interior',
      outdoor: 'Exterior',
      covered: 'Semicubierto',
    };
    return environment ? labels[environment] : 'Sin definir';
  }

  private nowLabel(): string {
    const now = new Date();
    return `Hoy, ${new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(now)}`;
  }
}
