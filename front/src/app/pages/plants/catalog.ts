import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface CatalogPlant {
  name: string;
  location: string;
  status: 'Saludable' | 'Atender';
  moisture: number;
  nextWatering: string;
  category: 'Vegetales' | 'Aromáticas' | 'Suculentas' | 'Flores';
  image: string;
  alt: string;
}

@Component({
  selector: 'app-plant-catalog',
  imports: [RouterLink],
  templateUrl: './catalog.html',
  styleUrl: './catalog.css',
})
export class PlantCatalog {
  readonly searchTerm = signal('');
  readonly selectedCategory = signal('Todos');
  readonly categories = ['Todos', 'Vegetales', 'Aromáticas', 'Suculentas', 'Flores'];

  readonly plants: CatalogPlant[] = [
    { name: 'Jazmín', location: 'Maceta Balcón / Interior', status: 'Saludable', moisture: 58, nextWatering: 'En ~2 días', category: 'Flores', image: '/plants/Jazm%C3%ADn.jpg', alt: 'Jazmín' },
    { name: 'Menta', location: 'Huerto Maceta', status: 'Saludable', moisture: 81, nextWatering: 'En ~12 horas', category: 'Aromáticas', image: '/plants/Menta.jpg', alt: 'Menta' },
    { name: 'Albahaca Dulce', location: 'Huerto Maceta', status: 'Atender', moisture: 45, nextWatering: 'Requiere riego', category: 'Aromáticas', image: '/plants/Albahaca%20Dulce.jpg', alt: 'Albahaca dulce' },
    { name: 'Margaritas', location: 'Jardín Exterior', status: 'Saludable', moisture: 38, nextWatering: 'Mañana, 8:00', category: 'Flores', image: '/plants/Margaritas.jpg', alt: 'Margaritas' },
    { name: 'Orquídea', location: 'Jardín Exterior', status: 'Saludable', moisture: 55, nextWatering: 'En 2 días', category: 'Flores', image: '/plants/Orqu%C3%ADdea.jpg', alt: 'Orquídea' },
    { name: 'Lengua de suegra', location: 'Maceta Balcón', status: 'Saludable', moisture: 62, nextWatering: 'En 6 horas', category: 'Suculentas', image: '/plants/Lengua%20de%20suegra.jpg', alt: 'Lengua de suegra' },
    { name: 'Rosas', location: 'Jardín Exterior', status: 'Saludable', moisture: 22, nextWatering: 'En 6 días', category: 'Flores', image: '/plants/Rosas.jpg', alt: 'Rosas' },
    { name: 'Aloe Vera', location: 'Maceta Interior', status: 'Atender', moisture: 40, nextWatering: 'En 4 días', category: 'Suculentas', image: '/plants/Aloe%20Vera.jpg', alt: 'Aloe vera' },
  ];

  readonly filteredPlants = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    const category = this.selectedCategory();

    return this.plants.filter((plant) => {
      const matchesCategory = category === 'Todos' || plant.category === category;
      const matchesSearch =
        !search || `${plant.name} ${plant.location} ${plant.category}`.toLocaleLowerCase().includes(search);
      return matchesCategory && matchesSearch;
    });
  });
}
