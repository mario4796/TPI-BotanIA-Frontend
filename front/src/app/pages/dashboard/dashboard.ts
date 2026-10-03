import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface PlantCard {
  name: string;
  kind: string;
  status: string;
  statusClass: 'healthy' | 'attention' | 'critical';
  nextWatering: string;
  image: string;
  imageAlt: string;
}

interface AlertItem {
  title: string;
  description: string;
  label: string;
  severity: 'critical' | 'warning';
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
    {
      name: 'Philodendron',
      kind: 'Planta · Maceta',
      status: 'Saludable',
      statusClass: 'healthy',
      nextWatering: 'En ~18 horas',
      image: '/plants/philodendron.webp',
      imageAlt: 'Philodendron verde en una maceta clara',
    },
    {
      name: 'Poto',
      kind: 'Planta · Maceta',
      status: 'Atender',
      statusClass: 'attention',
      nextWatering: 'En ~4 horas',
      image: '/plants/poto.webp',
      imageAlt: 'Poto de hojas verdes y variegadas en una maceta clara',
    },
    {
      name: 'Sansevieria',
      kind: 'Planta · Maceta',
      status: 'Crítica',
      statusClass: 'critical',
      nextWatering: 'Riego inmediato',
      image: '/plants/Lengua%20de%20suegra.jpg',
      imageAlt: 'Sansevieria o lengua de suegra en maceta',
    },
  ];

  readonly alerts: AlertItem[] = [
    {
      title: 'Sansevieria · Humedad crítica (12%)',
      description: 'Sustrato seco en Maceta Living. Riego inmediato sugerido.',
      label: 'Urgente',
      severity: 'critical',
      icon: 'water_drop',
    },
    {
      title: 'Temperatura elevada en balcón (31°C)',
      description: 'Fuerte radiación directa sobre Poto. Mover a semisombra.',
      label: 'Atención',
      severity: 'warning',
      icon: 'device_thermostat',
    },
  ];
}
