import { Component, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantClimateImpact } from '../../../climate/models/weather.model';
import { WeatherService } from '../../../climate/services/weather.service';
import { LocationContextStore } from '../../../locations/services/location-context.store';
import { PlantCatalogItem } from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';

const MOCK_PLANTS: PlantCatalogItem[] = [
  {
    id: 'monstera-deliciosa',
    name: 'Monstera Deliciosa',
    scientificName: 'Monstera deliciosa',
    category: 'Otras',
    location: 'Living · Ventana este',
    image: '/plants/plant-monstera.jpg',
    alt: 'Foto de Monstera Deliciosa',
    moisture: 68,
    nextWatering: 'En 2 días',
    status: 'Saludable',
  },
  {
    id: 'albahaca-genovesa',
    name: 'Albahaca Genovesa',
    scientificName: 'Ocimum basilicum',
    category: 'Aromáticas',
    location: 'Balcón · Maceta terracota',
    image: '/plants/plant-albahaca.jpg',
    alt: 'Foto de Albahaca Genovesa',
    moisture: 35,
    nextWatering: 'Hoy',
    status: 'Atender',
  },
  {
    id: 'suculenta-echeveria',
    name: 'Suculenta Echeveria',
    scientificName: 'Echeveria elegans',
    category: 'Suculentas',
    location: 'Escritorio · Maceta cerámica',
    image: '/plants/plant-suculenta.jpg',
    alt: 'Foto de Suculenta Echeveria',
    moisture: 18,
    nextWatering: 'En 5 días',
    status: 'Saludable',
  },
];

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
  readonly plants = signal<PlantCatalogItem[]>(MOCK_PLANTS);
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
        this.plants.set(plants.length ? plants : MOCK_PLANTS);
        this.loading.set(false);
      },
      error: () => {
        if (requestVersion !== this.plantsRequestVersion) return;
        // Fallback a plantas mockeadas para visualizar el diseño sin backend levantado
        this.plants.set(MOCK_PLANTS);
        this.loadError.set(false);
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
        // En caso de estar sin backend, permitimos la eliminación visual
        this.plants.update((plants) => plants.filter((item) => item.id !== plant.id));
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
