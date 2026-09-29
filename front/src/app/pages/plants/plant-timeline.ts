import { Component, computed, signal } from '@angular/core';
import { PlantFile, PlantFileHeader } from '../../components/plant-file-header/plant-file-header';
import {
  TimelineMilestone,
  TimelineMilestoneData,
  TimelineStatus,
} from '../../components/timeline-milestone/timeline-milestone';

type TimelineFilter = 'all' | 'critical' | 'photos';

@Component({
  selector: 'app-plant-timeline',
  imports: [PlantFileHeader, TimelineMilestone],
  templateUrl: './plant-timeline.html',
  styleUrl: './plant-timeline.css',
})
export class PlantTimeline {
  readonly plant: PlantFile = {
    name: 'Jazmín Chino',
    scientificName: 'Jasminum polyanthum',
    photo: '/plants/jazmin-chino.jpg',
    photoAlt: 'Jazmín chino en maceta de barro con signos de deshidratación',
    caseLabel: 'HISTORIAL',
    location: 'Living ventana · En maceta',
    backLink: '/plantas/jazmin-chino/plan-rescate',
  };

  readonly filter = signal<TimelineFilter>('all');
  readonly expandedIds = signal<Set<string>>(new Set(['hoy-critico']));
  readonly milestones = signal<TimelineMilestoneData[]>([
    {
      id: 'hoy-critico',
      status: 'critical',
      title: 'Crítico (Marchita)',
      dateLabel: 'HOY',
      time: '08:20 AM',
      source: 'Alerta Automática',
      actionBadge: '1 Acción de rescate',
      description:
        'Marchitez foliar aguda y desecación en botones florales. El cepellón de barro se encuentra deshidratado y agrietado tras exposición solar directa sin reposición hídrica. Peligro inminente de abscisión generalizada de flores.',
      protocol: {
        title: 'Protocolo de Emergencia BotanIA: Inmersión de Cepellón',
        body: 'Inmersión de emergencia del cepellón durante 15 minutos en agua tibia declorada (20°C). Retirar flores secas marchitas y reubicar a sombra luminosa ventilada.',
      },
      observations: [
        {
          id: 'obs-1',
          author: 'Julián',
          timeLabel: 'Hoy, 08:35 AM',
          text: 'Detecté hojas marchitas y tierra resquebrajada al sol de la mañana; aplico protocolo de emergencia BotanIA e inicio inmersión en batea.',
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
      title: 'Atención (Exceso de riego)',
      dateLabel: 'Ayer · 26 Sep 2026',
      time: '17:15 PM',
      source: 'Alerta Automática',
      actionBadge: '1 Alerta preventiva',
      description:
        'La humedad del sustrato cayó del 54% al 22% en 72 horas. El jazmín todavía sostiene turgencia en hojas nuevas, pero el descenso acelerado anticipa estrés hídrico si no se corrige el riego ni se atenúa el sol de la ventana este.',
      protocol: {
        title: 'Alerta preventiva BotanIA: anticipar el riego',
        body: 'Regá de forma moderada y medí de nuevo en 30 minutos. Si la humedad sigue por debajo del 35%, adelantá sombra parcial y evitá fertilizar hasta estabilizar el cepellón.',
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
      title: 'Saludable (Floración Activa)',
      dateLabel: '23 Sep 2026',
      time: '10:00 AM',
      source: 'Registro inicial',
      extraBadge: 'Óptimo',
      description:
        'Alta de la ficha con floración activa, aroma suave y turgencia foliar óptima. El cepellón de barro se encontraba húmedo de forma uniforme y el sensor quedó emparejado en el living, ventana este.',
      observations: [
        {
          id: 'obs-0',
          author: 'Julián',
          timeLabel: '23 Sep 2026, 10:12 AM',
          text: 'Registré el jazmín con botones florales cerrados, tutor metálico y maceta de barro. Humedad estable y muy buen estado general.',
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
  ]);

  readonly filters: { id: TimelineFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'critical', label: 'Alertas críticas' },
    { id: 'photos', label: 'Fotos' },
  ];

  readonly filteredMilestones = computed(() => {
    const selected = this.filter();
    return this.milestones().filter((item) => {
      if (selected === 'critical') {
        return item.status === 'critical';
      }
      if (selected === 'photos') {
        return item.hasPhoto;
      }
      return true;
    });
  });

  readonly hitCount = computed(() => this.filteredMilestones().length);
  readonly allCollapsed = computed(() =>
    this.filteredMilestones().every((item) => !this.expandedIds().has(item.id)),
  );

  setFilter(next: TimelineFilter): void {
    this.filter.set(next);
  }

  isExpanded(id: string): boolean {
    return this.expandedIds().has(id);
  }

  statusIcon(status: TimelineStatus): string {
    const icons: Record<TimelineStatus, string> = {
      critical: 'info',
      attention: 'warning',
      healthy: 'check_circle',
    };
    return icons[status];
  }

  toggle(id: string): void {
    this.expandedIds.update((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  toggleAll(): void {
    if (this.allCollapsed()) {
      this.expandedIds.set(new Set(this.filteredMilestones().map((item) => item.id)));
      return;
    }
    this.expandedIds.set(new Set());
  }

  addObservation(id: string, text: string): void {
    this.milestones.update((list) =>
      list.map((item) =>
        item.id === id
          ? {
              ...item,
              observations: [
                ...item.observations,
                {
                  id: `obs-${crypto.randomUUID()}`,
                  author: 'Julián',
                  timeLabel: this.nowLabel(),
                  text,
                },
              ],
            }
          : item,
      ),
    );
  }

  private nowLabel(): string {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const hour12 = hours % 12 || 12;
    const suffix = hours >= 12 ? 'PM' : 'AM';
    return `Hoy, ${hour12.toString().padStart(2, '0')}:${minutes} ${suffix}`;
  }
}
