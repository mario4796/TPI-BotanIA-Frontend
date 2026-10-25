import { inject, Injectable } from '@angular/core';
import { delay, Observable, of } from 'rxjs';
import { AuthStore } from '../../auth/services/auth.store';
import {
  EmergencyPlanData,
  PlantTimelineData,
  ProvisionalPlantData,
  SeedSheetData,
  TimelineMilestoneData,
} from '../models/plant.model';

const RESPONSE_DELAY_MS = 350;

@Injectable({ providedIn: 'root' })
export class PlantDemoService {
  private readonly authStore = inject(AuthStore);
  private readonly timeline = this.createJazminTimeline();
  private readonly emergencyPlan = this.createJazminEmergencyPlan();
  private readonly seeds = new Map<string, SeedSheetData>([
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
        calendario: []
      },
    ],
  ]);

  getProvisionalPlant(_query: string): Observable<ProvisionalPlantData | undefined> {
    return of(undefined).pipe(delay(RESPONSE_DELAY_MS));
  }

  identifyPlantFromPhoto(_fileName: string): Observable<ProvisionalPlantData | undefined> {
    return this.getProvisionalPlant('monstera');
  }

  getPlantTimeline(id: string): Observable<PlantTimelineData | undefined> {
    const author = this.currentAuthorName();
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
      milestones: this.timeline.map((item) => this.cloneMilestone(item, author)),
    }).pipe(delay(RESPONSE_DELAY_MS));
  }

  getEmergencyPlan(id: string): Observable<EmergencyPlanData | undefined> {
    const plan = this.cloneEmergencyPlan(this.emergencyPlan);
    return of({ ...plan, plantId: id }).pipe(delay(RESPONSE_DELAY_MS));
  }

  addObservation(_plantId: string, milestoneId: string, text: string): Observable<boolean> {
    const milestone = this.timeline.find((item) => item.id === milestoneId);
    const observation = text.trim();
    if (!milestone || !observation) {
      return of(false).pipe(delay(RESPONSE_DELAY_MS));
    }

    milestone.observations.push({
      id: `obs-${crypto.randomUUID()}`,
      author: this.currentAuthorName(),
      timeLabel: this.nowLabel(),
      text: observation,
    });
    return of(true).pipe(delay(RESPONSE_DELAY_MS));
  }

  confirmSeedWatering(id: string): Observable<boolean> {
    const seed = this.findSeed(id);
    if (!seed) {
      return of(false).pipe(delay(RESPONSE_DELAY_MS));
    }
    seed.regadaHoy = true;
    return of(true).pipe(delay(RESPONSE_DELAY_MS));
  }

  markSeedConverted(id: string): void {
    const seed = this.findSeed(id);
    if (seed) {
      this.seeds.delete(seed.id);
    }
  }

  private findSeed(id: string): SeedSheetData | undefined {
    const normalizedId = id.trim().toLocaleLowerCase();
    return [...this.seeds.values()].find(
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
            author: '',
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
            author: '',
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

  private cloneMilestone(item: TimelineMilestoneData, defaultAuthor: string): TimelineMilestoneData {
    return {
      ...item,
      protocol: item.protocol ? { ...item.protocol } : undefined,
      observations: item.observations.map((observation) => ({
        ...observation,
        author: observation.author || defaultAuthor,
      })),
      telemetry: { ...item.telemetry },
    };
  }

  private currentAuthorName(): string {
    const displayName = this.authStore.currentUser()?.displayName?.trim();
    return displayName ? displayName.split(/\s+/)[0] : 'Mi jardín';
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

  private nowLabel(): string {
    const now = new Date();
    return `Hoy, ${new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(now)}`;
  }
}
