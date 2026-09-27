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
    { name: 'Jazmín', location: 'Maceta Balcón / Interior', status: 'Saludable', moisture: 58, nextWatering: 'En ~2 días', category: 'Flores', image: '/potted-plant.png', alt: 'Planta frondosa junto a una ventana' },
    { name: 'Menta', location: 'Huerto Maceta', status: 'Saludable', moisture: 81, nextWatering: 'En ~12 horas', category: 'Aromáticas', image: 'https://images.unsplash.com/photo-1497250681960-ef046c08a56e?auto=format&fit=crop&w=800&q=80', alt: 'Planta aromática de hojas verdes' },
    { name: 'Albahaca Dulce', location: 'Huerto Maceta', status: 'Atender', moisture: 45, nextWatering: 'Requiere riego', category: 'Aromáticas', image: 'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=800&q=80', alt: 'Hojas verdes de una planta de huerta' },
    { name: 'Margaritas', location: 'Jardín Exterior', status: 'Saludable', moisture: 38, nextWatering: 'Mañana, 8:00', category: 'Flores', image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80', alt: 'Flores de jardín a plena luz' },
    { name: 'Orquídea', location: 'Jardín Exterior', status: 'Saludable', moisture: 55, nextWatering: 'En 2 días', category: 'Flores', image: 'https://images.unsplash.com/photo-1591955506264-3f5a6834570a?auto=format&fit=crop&w=800&q=80', alt: 'Orquídea en maceta' },
    { name: 'Lengua de suegra', location: 'Maceta Balcón', status: 'Saludable', moisture: 62, nextWatering: 'En 6 horas', category: 'Suculentas', image: 'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&w=800&q=80', alt: 'Planta de hojas largas en maceta' },
    { name: 'Rosas', location: 'Jardín Exterior', status: 'Saludable', moisture: 22, nextWatering: 'En 6 días', category: 'Flores', image: 'https://images.unsplash.com/photo-1494972308805-463bc619d34e?auto=format&fit=crop&w=800&q=80', alt: 'Rosas en flor' },
    { name: 'Aloe Vera', location: 'Maceta Interior', status: 'Atender', moisture: 40, nextWatering: 'En 4 días', category: 'Suculentas', image: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80', alt: 'Planta suculenta de interior' },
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
