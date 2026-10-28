import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SeedSheet } from '../../components/seed-sheet/seed-sheet';
import { SeedlingSheet } from '../../components/seedling-sheet/seedling-sheet';
import { PlantSheet } from '../../components/plant-sheet/plant-sheet';
import {
  PlantSheetData,
  SeedSheetData,
  SeedlingMilestone,
  SeedlingSheetData,
} from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';
import { NotificationStore } from '../../../notifications/services/notification.store';

@Component({
  selector: 'app-plant-detail',
  standalone: true,
  imports: [SeedSheet, SeedlingSheet, PlantSheet, RouterLink],
  templateUrl: './plant-detail.html',
  styleUrl: './plant-detail.css',
})
export class PlantDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly plantService = inject(PlantService);
  private readonly notificationStore = inject(NotificationStore);

  readonly plant = signal<PlantSheetData | null>(null);
  readonly seed = signal<SeedSheetData | null>(null);
  readonly seedling = signal<SeedlingSheetData | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly loadError = signal(false);
  readonly convertingSeed = signal(false);
  readonly seedConversionError = signal(false);
  readonly seedWateringError = signal(false);
  readonly uploadingSeedlingPhoto = signal(false);
  readonly seedlingPhotoUploadError = signal(false);
  readonly savingSeedlingProgress = signal(false);
  readonly seedlingProgressSaveError = signal(false);
  readonly transplantingSeedling = signal(false);
  readonly seedlingTransplantError = signal(false);
  readonly archivingPlant = signal(false);
  readonly archivePlantError = signal(false);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.loadRegistration(params.get('id'));
    });
  }

  confirmSeedWatering(): void {
    const seedId = this.seed()?.id;
    if (!seedId) return;

    this.seedWateringError.set(false);
    this.plantService.confirmSeedWatering(seedId).subscribe({
      next: (confirmed) => {
        if (confirmed) {
          // 2. FUNDAMENTAL: Recargar avisos para que desaparezca el botón
          this.notificationStore.loadNotifications();

          // 3. Recarga la ficha completa de fondo
          this.refreshRegistrationSilently();
        }
      },
      error: () => this.seedWateringError.set(true),
    });
  }

  convertSeedToPlant(): void {
    const seedId = this.seed()?.id;
    if (!seedId || this.convertingSeed()) {
      return;
    }

    this.convertingSeed.set(true);
    this.seedConversionError.set(false);
    this.seedWateringError.set(false);
    this.plantService.convertSeedToPlant(seedId).subscribe({
      next: (plant) => {
        this.convertingSeed.set(false);
        this.loadRegistration(plant.id);
      },
      error: () => {
        this.convertingSeed.set(false);
        this.seedConversionError.set(true);
      },
    });
  }

  uploadSeedlingPhoto(photo: File): void {
    const seedlingId = this.seedling()?.id;
    if (!seedlingId || this.uploadingSeedlingPhoto()) return;

    this.uploadingSeedlingPhoto.set(true);
    this.seedlingPhotoUploadError.set(false);
    this.plantService.uploadSeedlingPhoto(seedlingId, photo).subscribe({
      next: (seedling) => {
        this.seedling.set(seedling);
        this.uploadingSeedlingPhoto.set(false);
      },
      error: () => {
        this.uploadingSeedlingPhoto.set(false);
        this.seedlingPhotoUploadError.set(true);
      },
    });
  }

  updateSeedlingProgress(completedMilestones: SeedlingMilestone[]): void {
    const seedlingId = this.seedling()?.id;
    if (!seedlingId || this.savingSeedlingProgress()) return;

    this.savingSeedlingProgress.set(true);
    this.seedlingProgressSaveError.set(false);
    this.plantService.updateSeedlingProgress(seedlingId, completedMilestones).subscribe({
      next: (seedling) => {
        this.seedling.set(seedling);
        this.savingSeedlingProgress.set(false);
      },
      error: () => {
        this.savingSeedlingProgress.set(false);
        this.seedlingProgressSaveError.set(true);
      },
    });
  }

  archivePlant(): void {
    const plantId = this.plant()?.id;
    if (!plantId || this.archivingPlant()) return;

    this.archivingPlant.set(true);
    this.archivePlantError.set(false);
    this.plantService.archivePlant(plantId).subscribe({
      next: () => {
        this.archivingPlant.set(false);
        void this.router.navigate(['/plantas']);
      },
      error: () => {
        this.archivingPlant.set(false);
        this.archivePlantError.set(true);
      },
    });
  }

  transplantSeedling(): void {
    const seedlingId = this.seedling()?.id;
    if (!seedlingId || this.transplantingSeedling()) return;

    this.transplantingSeedling.set(true);
    this.seedlingTransplantError.set(false);
    this.plantService.transplantSeedling(seedlingId).subscribe({
      next: () => {
        this.transplantingSeedling.set(false);
        this.loadRegistration(seedlingId);
      },
      error: () => {
        this.transplantingSeedling.set(false);
        this.seedlingTransplantError.set(true);
      },
    });
  }

  loadRegistration(id: string | null = this.route.snapshot.paramMap.get('id')): void {
    if (!id) {
      this.loading.set(false);
      this.notFound.set(true);
      return;
    }

    this.loading.set(true);
    this.notFound.set(false);
    this.loadError.set(false);
    this.plant.set(null);
    this.seed.set(null);
    this.seedling.set(null);
    this.seedConversionError.set(false);
    this.seedlingPhotoUploadError.set(false);
    this.seedlingProgressSaveError.set(false);
    this.seedlingTransplantError.set(false);
    this.plantService.getPlantRegistration(id).subscribe({
      next: (registration) => {
        if (!registration) {
          this.notFound.set(true);
        } else if (registration.kind === 'plant') {
          this.plant.set(registration.data);
        } else if (registration.kind === 'seed') {
          this.seed.set(registration.data);
        } else {
          this.seedling.set(registration.data);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  refreshRegistrationSilently(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;

    this.plantService.getPlantRegistration(id).subscribe({
      next: (registration) => {
        if (registration?.kind === 'plant') {
          this.plant.set(registration.data); // Actualiza la planta sin poner 'loading' en true
        } else if (registration?.kind === 'seed') {
          this.seed.set(registration.data);
        } else if (registration?.kind === 'seedling') {
          this.seedling.set(registration.data);
        }
      },
      // Si falla la recarga silenciosa ignoramos el error para no romper la vista actual
      error: () => console.warn('Error al actualizar datos de la planta en segundo plano'),
    });
  }
}

export { PlantDetail as FichaOficial };
