import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, delay, map, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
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
  RecreationalDiagnosisResult,
  RescueStep,
  SeedSheetData,
  TimelineMilestoneData,
  PlantCatalogItemDto,
  SeedSheetDto,
  PlantOrSeedSheetDto,
} from './plant.model';
import { isSeedSheetDto, toCatalogItem, toPlantSheet, toSeedSheet } from './plant.mapper';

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

const RESPONSE_DELAY_MS = 350;
const MOCK_OWNER_ID = 'user-demo';

@Injectable({
  providedIn: 'root',
})
export class PlantService {
  private readonly http = inject(HttpClient);
   private readonly baseUrl = `${environment.apiUrl}/plants`;
  private readonly mockedPlants: MockPlantRecord[] = [];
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

 

 getPlants(userId?: string): Observable<PlantCatalogItem[]> {
    return this.http
      .get<PlantCatalogItemDto[]>(this.baseUrl, { params: this.userParams(userId) })
      .pipe(map((items) => items.map(toCatalogItem)));
  }

  getSheetById(id: string, userId?: string): Observable<PlantSheetData | SeedSheetData> {
    return this.http
      .get<PlantOrSeedSheetDto>(`${this.baseUrl}/${id}`, { params: this.userParams(userId) })
      .pipe(map((dto) => (isSeedSheetDto(dto) ? toSeedSheet(dto) : toPlantSheet(dto))));
  }

  getSeedSheetById(id: string, userId?: string): Observable<SeedSheetData> {
    return this.http
      .get<SeedSheetDto>(`${this.baseUrl}/${id}/seed`, { params: this.userParams(userId) })
      .pipe(map(toSeedSheet));
  }

  private userParams(userId?: string): HttpParams {
    return userId ? new HttpParams().set('userId', userId) : new HttpParams();
  }

  getPlantRegistration(id: string): Observable<PlantRegistrationView | undefined> {
    return this.getSheetById(id).pipe(
      map((sheet): PlantRegistrationView =>
        'fechaSiembra' in sheet
          ? { kind: 'seed', data: sheet }
          : { kind: 'plant', data: sheet },
      ),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 404) {
          return of(undefined);
        }
        return throwError(() => error);
      }),
    );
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
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const plant: Plant = {
      id,
      ownerUserId: MOCK_OWNER_ID,
      speciesId: request.speciesId,
      locationId: request.locationId,
      locationName: request.locationName,
      name: request.name,
      lifecycleStage: request.lifecycleStage,
      environment: request.environment,
      potType: request.potType,
      potVolumeLiters: request.potVolumeLiters,
      acquiredAt: request.acquiredAt,
      notes: request.notes,
      createdAt: now,
      updatedAt: now,
    };
    const category = request.category ?? this.categoryFor(request.commonName);
    const species: MockPlantSpecies = {
      commonName: request.commonName,
      scientificName: request.scientificName,
      category,
      imageUrl: request.imageUrl ?? '/plants/potted-plant.png',
      description: 'Ficha creada desde el flujo de alta. Los datos de cuidado son orientativos.',
      light: { type: 'Sin especificar', detail: 'Completá la ficha de cuidados.', percentage: 50 },
      idealMoisture: 'Sin datos',
      tags: `${request.scientificName} • ${category}`,
    };
    this.mockedPlants.unshift({
      plant,
      species,
      healthStatus: 'Sin diagnóstico',
      moisture: null,
      sensor: { connected: false },
      tasks: [],
      timeline: [],
    });
    return of(plant).pipe(delay(RESPONSE_DELAY_MS));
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
      .post<Plant>(`${this.baseUrl}/seeds/${encodeURIComponent(id)}/convert`, null)
      .pipe(
        tap((plant) => {
          if (seed) {
            this.cacheConvertedSeed(seed, plant);
          }
        }),
      );
  }

  getRecreationalDiagnosis(): Observable<RecreationalDiagnosisResult> {
    return of({
      confidence: 98,
      commonName: 'Jacarandá',
      scientificName: 'Jacaranda mimosifolia',
      habit: 'Árbol caducifolio nativo, común en veredas y parques urbanos.',
      light: 'Sol directo pleno. Muy resistente una vez establecido.',
      visualDiagnosis: 'Follaje saludable sin signos aparentes de hongos o plagas.',
    }).pipe(delay(RESPONSE_DELAY_MS));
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

  

  private categoryFor(name: string): PlantCatalogItem['category'] {
    const record = this.mockedPlants.find(
      (plant) => plant.species.commonName.toLocaleLowerCase() === name.toLocaleLowerCase(),
    );
    return record?.species.category ?? 'Otras';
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
