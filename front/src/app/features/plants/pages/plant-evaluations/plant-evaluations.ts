import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { photoHealthLabel, photoHealthTone, photoKindLabel } from '../../models/plant-photo-labels';
import {
  PlantDiagnosisApiService,
  PlantPhotoTimelineEntry,
} from '../../services/plant-diagnosis-api.service';
import { PlantService } from '../../services/plant.service';

@Component({
  selector: 'app-plant-evaluations',
  imports: [DatePipe, RouterLink],
  templateUrl: './plant-evaluations.html',
  styleUrl: './plant-evaluations.css',
})
export class PlantEvaluations implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly plantService = inject(PlantService);
  private readonly diagnosisApi = inject(PlantDiagnosisApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly photoKindLabel = photoKindLabel;
  readonly photoHealthLabel = photoHealthLabel;
  readonly photoHealthTone = photoHealthTone;

  readonly plantId = signal('');
  readonly plantName = signal('');
  readonly photos = signal<PlantPhotoTimelineEntry[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly notFound = signal(false);
  readonly photoActionError = signal<string | null>(null);
  readonly photoActionPending = signal<string | null>(null);

  readonly criticalCount = computed(
    () => this.photos().filter((photo) => photoHealthTone(photo.healthStatus) === 'critical').length,
  );
  readonly showNextPhotoHint = computed(() => this.photos().length === 1);

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.load(params.get('id') ?? '');
    });
  }

  load(id = this.plantId()): void {
    this.plantId.set(id);
    this.photoActionError.set(null);
    if (!id) {
      this.loading.set(false);
      this.notFound.set(true);
      this.loadError.set(false);
      return;
    }

    this.loading.set(true);
    this.loadError.set(false);
    this.notFound.set(false);
    forkJoin({
      registration: this.plantService.getPlantRegistration(id),
      photos: this.diagnosisApi.getPlantPhotoTimeline(id),
    }).subscribe({
      next: ({ registration, photos }) => {
        if (registration?.kind !== 'plant') {
          this.notFound.set(true);
          this.plantName.set('');
          this.photos.set([]);
        } else {
          this.plantName.set(registration.data.nombre);
          this.photos.set(this.oldestFirst(photos));
        }
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  archivePhoto(photo: PlantPhotoTimelineEntry): void {
    if (
      !globalThis.confirm(
        `¿Archivar la foto del ${new Date(photo.capturedAt).toLocaleString()}? Podés conservarla, pero dejará de aparecer en esta línea de tiempo.`,
      )
    ) {
      return;
    }

    this.updatePhoto(photo, 'archive');
  }

  deletePhoto(photo: PlantPhotoTimelineEntry): void {
    if (
      !globalThis.confirm(
        `¿Eliminar definitivamente la foto del ${new Date(photo.capturedAt).toLocaleString()} y su diagnóstico asociado? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }

    this.updatePhoto(photo, 'delete');
  }

  private updatePhoto(photo: PlantPhotoTimelineEntry, action: 'archive' | 'delete'): void {
    const plantId = this.plantId();
    this.photoActionError.set(null);
    this.photoActionPending.set(photo.id);
    const request =
      action === 'archive'
        ? this.diagnosisApi.archivePlantPhoto(plantId, photo.id)
        : this.diagnosisApi.deletePlantPhoto(plantId, photo.id);

    request.subscribe({
      next: () => {
        this.photos.update((photos) => photos.filter((item) => item.id !== photo.id));
        this.photoActionPending.set(null);
      },
      error: () => {
        this.photoActionError.set(
          action === 'archive'
            ? 'No se pudo archivar la foto. Intentá de nuevo.'
            : 'No se pudo eliminar la foto y su diagnóstico. Intentá de nuevo.',
        );
        this.photoActionPending.set(null);
      },
    });
  }

  private oldestFirst(photos: PlantPhotoTimelineEntry[]): PlantPhotoTimelineEntry[] {
    return photos.slice().sort((left, right) => left.capturedAt.localeCompare(right.capturedAt));
  }
}