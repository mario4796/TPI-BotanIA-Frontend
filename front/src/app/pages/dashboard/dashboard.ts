import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface PlantCard {
  name: string;
  scientificName: string;
  location: string;
  status: string;
  statusClass: 'healthy' | 'attention' | 'warning';
  moisture: number;
  ideal: string;
  nextAction: string;
  icon: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  readonly plants: PlantCard[] = [
    { name: 'Monstera', scientificName: 'Monstera deliciosa', location: 'Living', status: 'Saludable', statusClass: 'healthy', moisture: 64, ideal: '55–70%', nextAction: 'Revisar en 2 días', icon: 'psychiatry' },
    { name: 'Albahaca', scientificName: 'Ocimum basilicum', location: 'Cocina', status: 'Necesita agua', statusClass: 'warning', moisture: 28, ideal: '50–65%', nextAction: 'Regar hoy', icon: 'eco' },
    { name: 'Suculenta', scientificName: 'Echeveria elegans', location: 'Balcón', status: 'Estrés leve', statusClass: 'attention', moisture: 42, ideal: '20–35%', nextAction: 'Evitar riego', icon: 'potted_plant' },
  ];
}
