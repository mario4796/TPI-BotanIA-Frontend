import { HttpClient, HttpErrorResponse } from '@angular/common/http';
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

interface CreatedPlantDto {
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
}

const RESPONSE_DELAY_MS = 350;
const MOCK_OWNER_ID = 'user-demo';

@Injectable({
  providedIn: 'root',
})
export class PlantService {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly baseUrl = `${environment.apiUrl}/plants`;
  private readonly mockedPlants: MockPlantRecord[] = [];
  private readonly mockedJazminTimeline = this.createJazminTimeline();
  private readonly mockedJazminEmergencyPlan = this.createJazminEmergencyPlan();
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
      .get<PlantCatalogItemDto[]>(this.baseUrl)
      .pipe(map((items) => items.map(toCatalogItem)));
  }

  getSheetById(id: string): Observable<PlantSheetData | SeedSheetData> {
    return this.http
      .get<PlantOrSeedSheetDto>(`${this.baseUrl}/${encodeURIComponent(id)}`)
      .pipe(map((dto) => (isSeedSheetDto(dto) ? toSeedSheet(dto) : toPlantSheet(dto))));
  }

  getSeedSheetById(id: string): Observable<SeedSheetData> {
    return this.http
      .get<SeedSheetDto>(`${this.baseUrl}/${encodeURIComponent(id)}/seed`)
      .pipe(map(toSeedSheet));
  }

  getPlantRegistration(id: string): Observable<PlantRegistrationView | undefined> {
    return this.getSheetById(id).pipe(
      map((sheet): PlantRegistrationView =>
        'fechaSiembra' in sheet ? { kind: 'seed', data: sheet } : { kind: 'plant', data: sheet },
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
    return of({
      plant: {
        name: 'Jazmín Chino',
        scientificName: 'Jasminum polyanthum',
        photo: '/plants/jazmin-chino.jpg',
        photoAlt: 'Jazmín chino en floración',
        caseLabel: 'HISTORIAL',
        location: 'Living ventana · En maceta',
        backLink: `/ficha/${encodeURIComponent(id)}`,
      },
      milestones: this.mockedJazminTimeline.map((item) => this.cloneMilestone(item)),
    }).pipe(delay(RESPONSE_DELAY_MS));
  }

  getEmergencyPlan(id: string): Observable<EmergencyPlanData | undefined> {
    const plan = this.cloneEmergencyPlan(this.mockedJazminEmergencyPlan);
    return of({ ...plan, plantId: id }).pipe(delay(RESPONSE_DELAY_MS));
  }

  addObservation(_plantId: string, milestoneId: string, text: string): Observable<boolean> {
    const milestone = this.mockedJazminTimeline.find((item) => item.id === milestoneId);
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
      category: request.category ?? this.categoryFor(request.commonName),
      lifecycleStage: request.lifecycleStage,
      environment: request.environment,
      potType: request.potType,
      potVolumeLiters: request.potVolumeLiters,
      acquiredAt: request.acquiredAt,
      notes: request.notes,
      locationName: request.locationName,
    };
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) formData.append(key, String(value));
    }
    if (request.imageFile) formData.append('photo', request.imageFile);

    return this.http.post<CreatedPlantDto>(this.baseUrl, formData).pipe(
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
    return this.http
      .post<SeedSheetDto>(`${this.baseUrl}/seeds`, request)
      .pipe(map(toSeedSheet));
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
      steps: [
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
      ],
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
