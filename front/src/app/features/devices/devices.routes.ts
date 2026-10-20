import { Routes } from '@angular/router';

export const devicesRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Dispositivos',
    data: { breadcrumb: [{ label: 'Dispositivos' }] },
    loadComponent: () => import('./device-panel').then((m) => m.DevicePanel),
  },
  {
    path: 'agregar',
    title: 'BotanIA · Agregar dispositivo',
    data: {
      breadcrumb: [{ label: 'Dispositivos', routerLink: '/dispositivos' }, { label: 'Agregar' }],
    },
    loadComponent: () => import('./device-setup').then((m) => m.DeviceSetup),
  },
  {
    path: ':id',
    title: 'BotanIA · Detalle del dispositivo',
    data: {
      breadcrumb: [{ label: 'Dispositivos', routerLink: '/dispositivos' }, { label: 'Detalle' }],
    },
    loadComponent: () => import('./device-detail').then((m) => m.DeviceDetail),
  },
];
