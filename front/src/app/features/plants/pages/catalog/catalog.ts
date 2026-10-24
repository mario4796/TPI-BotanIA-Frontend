import { Component, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantClimateImpact } from '../../../climate/models/weather.model';
import { WeatherService } from '../../../climate/services/weather.service';
import { LocationContextStore } from '../../../locations/services/location-context.store';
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
  private readonly locationContext = inject(LocationContextStore);

  readonly searchTerm = signal('');
  readonly selectedCategory = signal('Todos');
  readonly categories = ['Todos', 'Vegetales', 'Aromáticas', 'Suculentas', 'Flores', 'Otras'];
  readonly plants = signal<PlantCatalogItem[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly climateImpacts = signal<PlantClimateImpact[]>([]);
  readonly deletingPlantId = signal<string | null>(null);
  readonly deleteError = signal(false);
  private plantsRequestVersion = 0;
  private impactsRequestVersion = 0;

  constructor() {
    effect(() => {
      const locationId = this.locationContext.activeLocationId();
      if (!locationId) return;
      untracked(() => {
        this.loadPlants(locationId);
        this.loadClimateImpacts(locationId);
      });
    });
  }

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
    // Las cargas dependen del domicilio activo y se disparan desde el effect.
  }

  loadPlants(locationId = this.locationContext.activeLocationId() ?? undefined): void {
    const requestVersion = ++this.plantsRequestVersion;
    this.loading.set(true);
    this.loadError.set(false);
    this.plantService.getPlants(locationId).subscribe({
      next: (plants) => {
        if (requestVersion !== this.plantsRequestVersion) return;
        this.plants.set(plants);
        this.loading.set(false);
      },
      error: () => {
        if (requestVersion !== this.plantsRequestVersion) return;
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

  private loadClimateImpacts(locationId: string): void {
    const requestVersion = ++this.impactsRequestVersion;
    this.weatherService.getPlantImpactsByLocationId(locationId).subscribe({
      next: (impacts) => {
        if (requestVersion === this.impactsRequestVersion) this.climateImpacts.set(impacts);
      },
      error: () => {
        if (requestVersion === this.impactsRequestVersion) this.climateImpacts.set([]);
      },
    });
  }

  private climatePriorityRank(priority: PlantClimateImpact['priority'] | undefined): number {
    if (priority === 'urgent') return 3;
    if (priority === 'attention') return 2;
    return 0;
  }
}
