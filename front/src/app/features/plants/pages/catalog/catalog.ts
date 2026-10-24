import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantClimateImpact } from '../../../climate/models/weather.model';
import { WeatherService } from '../../../climate/services/weather.service';
import { environment } from '../../../../../environments/environment';
import { PlantCatalogItem } from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';

@Component({
  selector: 'app-plant-catalog',
  imports: [RouterLink],
  templateUrl: './catalog.html',
  styleUrl: './catalog.css',
})
export class PlantCatalog implements OnInit {
  private readonly plantService = inject(PlantService);
  private readonly weatherService = inject(WeatherService);

  readonly searchTerm = signal('');
  readonly selectedCategory = signal('Todos');
  readonly categories = ['Todos', 'Vegetales', 'Aromáticas', 'Suculentas', 'Flores', 'Otras'];
  readonly plants = signal<PlantCatalogItem[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly climateImpacts = signal<PlantClimateImpact[]>([]);
  readonly deletingPlantId = signal<string | null>(null);
  readonly deleteError = signal(false);

  readonly filteredPlants = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    const category = this.selectedCategory();

    return this.plants()
      .filter((plant) => {
        const matchesCategory = category === 'Todos' || plant.category === category;
        const matchesSearch =
          !search ||
          `${plant.name} ${plant.scientificName} ${plant.location} ${plant.category}`
            .toLocaleLowerCase()
            .includes(search);
        return matchesCategory && matchesSearch;
      })
      .sort(
        (first, second) =>
          this.climatePriorityRank(this.climateImpactFor(second)?.priority) -
          this.climatePriorityRank(this.climateImpactFor(first)?.priority),
      );
  });

  ngOnInit(): void {
    this.loadPlants();
    this.loadClimateImpacts();
  }

  loadPlants(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.plantService.getPlants().subscribe({
      next: (plants) => {
        this.plants.set(plants);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  deletePlant(plant: PlantCatalogItem): void {
    if (this.deletingPlantId()) {
      return;
    }
    if (!globalThis.confirm(
      `¿Eliminar "${plant.name}" del catálogo? La planta dejará de aparecer, pero sus fotos e historial se conservarán archivados.`,
    )) {
      return;
    }

    this.deleteError.set(false);
    this.deletingPlantId.set(plant.id);
    this.plantService.deletePlant(plant.id).subscribe({
      next: () => {
        this.plants.update((plants) => plants.filter((item) => item.id !== plant.id));
        this.deletingPlantId.set(null);
      },
      error: () => {
        this.deleteError.set(true);
        this.deletingPlantId.set(null);
      },
    });
  }

  climateImpactFor(plant: PlantCatalogItem): PlantClimateImpact | undefined {
    const scientificName = plant.scientificName.trim().toLocaleLowerCase();
    return this.climateImpacts().find(
      (impact) => impact.speciesScientificName?.trim().toLocaleLowerCase() === scientificName,
    );
  }

  climatePriorityLabel(priority: PlantClimateImpact['priority']): string {
    if (priority === 'urgent') return 'Clima: crítico';
    if (priority === 'attention') return 'Clima: atención';
    return 'Clima: sin cambios';
  }

  private loadClimateImpacts(): void {
    this.weatherService.getPlantImpactsByLocationId(environment.weatherLocationId).subscribe({
      next: (impacts) => this.climateImpacts.set(impacts),
      error: () => this.climateImpacts.set([]),
    });
  }

  private climatePriorityRank(priority: PlantClimateImpact['priority'] | undefined): number {
    if (priority === 'urgent') return 3;
    if (priority === 'attention') return 2;
    return 0;
  }
}
