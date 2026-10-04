import { Routes } from '@angular/router';

export const devicesRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Dispositivos',
    data: { breadcrumb: [{ label: 'Dispositivos' }] },
    loadComponent: () => import('./device-panel').then((m) => m.DevicePanel),
  },
];
