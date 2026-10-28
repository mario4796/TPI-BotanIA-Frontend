import { Routes } from '@angular/router';

export const helpRoutes: Routes = [
  {
    path: 'dispositivos',
    title: 'BotanIA · Ayuda del ESP32',
    loadComponent: () => import('./device-help').then((m) => m.DeviceHelp),
  },
  {
    path: '',
    title: 'BotanIA · Centro de ayuda',
    loadComponent: () => import('./help').then((m) => m.Help),
  },
];
