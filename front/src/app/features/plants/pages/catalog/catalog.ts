import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlantCatalogItem } from '../../plant.model';
import { PlantService } from '../../plant.service';

@Component({
  selector: 'app-plant-catalog',
  imports: [RouterLink],
  templateUrl: './catalog.html',
  styleUrl: './catalog.css',
})
export class PlantCatalog implements OnInit {
  private readonly plantService = inject(PlantService);

  readonly searchTerm = signal('');
  readonly selectedCategory = signal('Todos');
  readonly categories = ['Todos', 'Vegetales', 'Aromáticas', 'Suculentas', 'Flores', 'Otras'];
  readonly plants = signal<PlantCatalogItem[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);

  readonly filteredPlants = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    const category = this.selectedCategory();

    return this.plants().filter((plant) => {
      const matchesCategory = category === 'Todos' || plant.category === category;
      const matchesSearch =
        !search ||
        `${plant.name} ${plant.scientificName} ${plant.location} ${plant.category}`
          .toLocaleLowerCase()
          .includes(search);
      return matchesCategory && matchesSearch;
    });
  });

  ngOnInit(): void {
    this.loadPlants();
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
}
