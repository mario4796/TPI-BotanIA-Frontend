import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SeedSheet } from '../../components/seed-sheet/seed-sheet';
import { SeedlingSheet } from '../../components/seedling-sheet/seedling-sheet';
import { PlantSheet } from '../../components/plant-sheet/plant-sheet';
import {
  PlantSheetData,
  SeedSheetData,
  SeedlingSheetData,
} from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';

@Component({
  selector: 'app-plant-detail',
  standalone: true,
  imports: [SeedSheet, SeedlingSheet, PlantSheet, RouterLink],
  templateUrl: './plant-detail.html',
  styleUrl: './plant-detail.css',
})
export class PlantDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly plantService = inject(PlantService);

  readonly plant = signal<PlantSheetData | null>(null);
  readonly seed = signal<SeedSheetData | null>(null);
  readonly seedling = signal<SeedlingSheetData | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly loadError = signal(false);
  readonly convertingSeed = signal(false);
  readonly seedConversionError = signal(false);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.loadRegistration(params.get('id'));
    });
  }

  confirmSeedWatering(): void {
    const seedId = this.seed()?.id;
    if (!seedId) {
      return;
    }
    this.plantService.confirmSeedWatering(seedId).subscribe((confirmed) => {
      if (confirmed) {
        this.loadRegistration(seedId);
      }
    });
  }

  convertSeedToPlant(): void {
    const seedId = this.seed()?.id;
    if (!seedId || this.convertingSeed()) {
      return;
    }

    this.convertingSeed.set(true);
    this.seedConversionError.set(false);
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
}

export { PlantDetail as FichaOficial };
