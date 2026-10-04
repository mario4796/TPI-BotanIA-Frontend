import { Routes } from '@angular/router';

export const devicesRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Dispositivos',
    data: { breadcrumb: [{ label: 'Dispositivos' }] },
    loadComponent: () => import('./panel-dispositivos').then((m) => m.PanelDispositivos),
  },
];
