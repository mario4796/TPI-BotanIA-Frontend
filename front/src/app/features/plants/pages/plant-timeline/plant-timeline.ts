import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { PlantFileHeader } from '../../components/plant-file-header/plant-file-header';
import { TimelineMilestone } from '../../components/timeline-milestone/timeline-milestone';
import { EvaluationFeedbackDto } from '../../models/evaluation-feedback.model';
import {
  PlantFile,
  PlantTimelineData,
  TimelineFilter,
  TimelineMilestoneData,
  TimelineStatus,
} from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';

@Component({
  selector: 'app-plant-timeline',
  imports: [PlantFileHeader, TimelineMilestone],
  templateUrl: './plant-timeline.html',
  styleUrl: './plant-timeline.css',
})
export class PlantTimeline implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly plantService = inject(PlantService);
  private readonly destroyRef = inject(DestroyRef);

  private plantId = '';
  private requestVersion = 0;
  private expandNewest = true;

  readonly currentPlantId = signal('');
  readonly plant = signal<PlantFile | null>(null);
  readonly filter = signal<TimelineFilter>('all');
  readonly expandedIds = signal<Set<string>>(new Set());
  readonly milestones = signal<TimelineMilestoneData[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly observationError = signal(false);
  readonly exportingPdf = signal(false);
  readonly exportError = signal(false);

  readonly filters: { id: TimelineFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    { id: 'care', label: 'Cuidados' },
    { id: 'critical', label: 'Alertas críticas' },
    { id: 'photos', label: 'Fotos' },
  ];

  readonly filteredMilestones = computed(() => {
    const selected = this.filter();
    return this.milestones().filter((item) => {
      if (selected === 'care') {
        const entryType = item.entryType ?? 'assessment';
        return entryType === 'care' || entryType === 'task';
      }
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
  readonly currentStatus = computed(
    () =>
      this.milestones().find((item) => (item.entryType ?? 'assessment') === 'assessment')?.status ??
      this.milestones()[0]?.status ??
      null,
  );
  readonly allCollapsed = computed(() =>
    this.filteredMilestones().every((item) => !this.expandedIds().has(item.id)),
  );

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.plantId = params.get('id') ?? '';
      this.currentPlantId.set(this.plantId);
      this.plant.set(null);
      this.milestones.set([]);
      this.filter.set('all');
      this.exportingPdf.set(false);
      this.exportError.set(false);
      this.expandNewest = true;
      this.loadTimeline();
    });
  }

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
    this.observationError.set(false);
    this.plantService
      .addObservation(this.plantId, id, text)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (added) => {
          if (added) {
            this.loadTimeline();
          }
        },
        error: () => this.observationError.set(true),
      });
  }

  updateMilestoneFeedback(milestoneId: string, feedback: EvaluationFeedbackDto | null): void {
    this.milestones.update((items) =>
      items.map((item) => (item.id === milestoneId ? { ...item, feedback } : item)),
    );
  }

  exportPdf(): void {
    const plantId = this.plantId;
    if (!plantId || this.exportingPdf()) {
      return;
    }

    this.exportingPdf.set(true);
    this.exportError.set(false);
    this.plantService
      .exportPlantTimelinePdf(plantId, this.filter())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          this.triggerPdfDownload(blob);
          this.exportingPdf.set(false);
        },
        error: () => {
          this.exportError.set(true);
          this.exportingPdf.set(false);
        },
      });
  }

  private triggerPdfDownload(blob: Blob): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = this.buildPdfFileName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private buildPdfFileName(): string {
    const rawName = this.plant()?.name ?? 'planta';
    const slug = rawName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `botania-historial-${slug || 'planta'}.pdf`;
  }

  loadTimeline(): void {
    const plantId = this.plantId;
    if (!plantId) {
      this.loading.set(false);
      this.loadError.set(true);
      return;
    }

    this.loading.set(true);
    this.loadError.set(false);
    this.observationError.set(false);

    const version = ++this.requestVersion;
    this.plantService
      .getPlantTimeline(plantId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (timeline: PlantTimelineData | undefined) => {
          if (version !== this.requestVersion) {
            return;
          }
          if (!timeline) {
            this.loadError.set(true);
          } else {
            this.plant.set(timeline.plant);
            this.milestones.set(timeline.milestones);
            if (this.expandNewest) {
              const newest = timeline.milestones[0];
              this.expandedIds.set(newest ? new Set([newest.id]) : new Set());
              this.expandNewest = false;
            }
          }
          this.loading.set(false);
        },
        error: () => {
          if (version !== this.requestVersion) {
            return;
          }
          this.loadError.set(true);
          this.loading.set(false);
        },
      });
  }
}