import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { WeatherWidget } from '../../components/weather-widget/weather-widget';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, WeatherWidget],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.css',
})
export class AppShell {
  readonly navigation = [
    { path: '/', label: 'Panel general', icon: 'dashboard' },
    { path: '/plantas', label: 'Mis plantas', icon: 'potted_plant' },
    { path: '/diagnostico', label: 'Diagnóstico IA', icon: 'auto_awesome' },
    { path: '/clima', label: 'Clima y cuidados', icon: 'partly_cloudy_day' },
    { path: '/calendario', label: 'Calendario', icon: 'calendar_month' },
    { path: '/dispositivos', label: 'Dispositivos', icon: 'sensors' },
  ];
}
