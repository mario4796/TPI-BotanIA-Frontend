import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface PlantCard {
  name: string;
  kind: string;
  status: string;
  statusClass: 'healthy' | 'attention' | 'critical';
  nextWatering: string;
  icon: string;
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
    { name: 'Philodendron', kind: 'Planta · Maceta', status: 'Saludable', statusClass: 'healthy', nextWatering: 'En ~18 horas', icon: 'psychiatry' },
    { name: 'Poto', kind: 'Planta · Maceta', status: 'Atender', statusClass: 'attention', nextWatering: 'En ~4 horas', icon: 'eco' },
    { name: 'Sansevieria', kind: 'Planta · Maceta', status: 'Crítica', statusClass: 'critical', nextWatering: 'Riego inmediato', icon: 'potted_plant' },
  ];

  readonly alerts: AlertItem[] = [
    { title: 'Sansevieria · Humedad crítica (12%)', description: 'Sustrato seco en Maceta Living. Riego inmediato sugerido.', label: 'Urgente', severity: 'critical', icon: 'water_drop' },
    { title: 'Temperatura elevada en balcón (31°C)', description: 'Fuerte radiación directa sobre Poto. Mover a semisombra.', label: 'Atención', severity: 'warning', icon: 'device_thermostat' },
  ];
}
