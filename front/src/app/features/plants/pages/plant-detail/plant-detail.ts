import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SeedSheet } from '../../components/seed-sheet/seed-sheet';
import { PlantSheet } from '../../components/plant-sheet/plant-sheet';
import { PlantSheetData, SeedSheetData } from '../../plant.model';
import { PlantService } from '../../plant.service';

@Component({
  selector: 'app-plant-detail',
  standalone: true,
  imports: [SeedSheet, PlantSheet, RouterLink],
  templateUrl: './plant-detail.html',
  styleUrl: './plant-detail.css',
})
export class PlantDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly plantService = inject(PlantService);

  readonly plant = signal<PlantSheetData | null>(null);
  readonly seed = signal<SeedSheetData | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly loadError = signal(false);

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
    if (!seedId) {
      return;
    }
    this.plantService.convertSeedToPlant(seedId).subscribe((plant) => {
      if (plant) {
        this.loadRegistration(plant.id);
      }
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
    this.plantService.getPlantRegistration(id).subscribe({
      next: (registration) => {
        if (!registration) {
          this.notFound.set(true);
        } else if (registration.kind === 'plant') {
          this.plant.set(registration.data);
        } else {
          this.seed.set(registration.data);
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
