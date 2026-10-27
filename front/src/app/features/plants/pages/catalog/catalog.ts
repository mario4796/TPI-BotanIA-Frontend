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
  readonly selectedCategory = signal('Todas');
  readonly categories = ['Todas', 'Planta', 'Plantín', 'Semilla'];
  readonly showDeleteModal = signal(false);
  readonly plantToDelete = signal<PlantCatalogItem | null>(null);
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
    const selectedTab = this.selectedCategory(); // 'Todas', 'Planta', 'Plantín', 'Semilla'

    return this.plants()
      .filter((plant) => {
        // 1. Verificamos si coincide la etapa de vida (LifecycleStage)
        let matchesLifecycle = false;
        switch (selectedTab) {
          case 'Todas': 
            matchesLifecycle = true; 
            break;
          case 'Semilla': 
            matchesLifecycle = plant.lifecycleStage === 'seed'; 
            break;
          case 'Plantín': 
            matchesLifecycle = plant.lifecycleStage === 'seedling'; 
            break;
          case 'Planta': 
          matchesLifecycle = plant.lifecycleStage === 'mature' || plant.lifecycleStage === 'juvenile'; 
          break;
        }

        // 2. Verificamos la búsqueda de texto (se mantiene igual)
        const matchesSearch =
          !search ||
          `${plant.name} ${plant.scientificName} ${plant.location} ${plant.category}`
            .toLocaleLowerCase()
            .includes(search);

        return matchesLifecycle && matchesSearch;
      })
      .sort(
        (first, second) =>
          this.climatePriorityRank(this.climateImpactFor(second)?.priority) -
          this.climatePriorityRank(this.climateImpactFor(first)?.priority),
      );
  });

  ngOnInit(): void {
    // Si no hay locationId aún, iniciamos la carga por defecto
    if (!this.locationContext.activeLocationId()) {
      this.loadPlants();
    }
  }

  loadPlants(locationId = this.locationContext.activeLocationId() ?? undefined): void {
    const requestVersion = ++this.plantsRequestVersion;
    this.loading.set(true);
    this.loadError.set(false);
    this.plantService.getPlants(locationId).subscribe({
      next: (plants) => {
        if (requestVersion !== this.plantsRequestVersion) return;
        this.plants.set(plants.length ? plants : []);
        this.loading.set(false);
      },
      error: () => {
        if (requestVersion !== this.plantsRequestVersion) return;
        // Fallback a plantas mockeadas para visualizar el diseño sin backend levantado
        this.plants.set([]);
        this.loadError.set(false);
        this.loading.set(false);
      },
    });
  }

  deletePlant(plant: PlantCatalogItem): void {
    if (this.deletingPlantId()) return;
    this.plantToDelete.set(plant);
    this.showDeleteModal.set(true);
  }

  confirmDelete(): void {
    const plant = this.plantToDelete();
    if (!plant) return;

    this.showDeleteModal.set(false);
    this.deleteError.set(false);
    this.deletingPlantId.set(plant.id);
    this.plantService.deletePlant(plant.id).subscribe({
      next: () => {
        this.plants.update((plants) => plants.filter((item) => item.id !== plant.id));
        this.deletingPlantId.set(null);
        this.plantToDelete.set(null);
      },
      error: () => {
        // En caso de estar sin backend, permitimos la eliminación visual
        this.plants.update((plants) => plants.filter((item) => item.id !== plant.id));
        this.deletingPlantId.set(null);
        this.plantToDelete.set(null);
      },
    });
  }

  cancelDelete(): void {
    this.showDeleteModal.set(false);
    this.plantToDelete.set(null);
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