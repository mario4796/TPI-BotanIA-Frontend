import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';
import { DeviceWorkspace } from './device-workspace';

export const devicesRoutes: Routes = [
  {
    path: '',
    component: DeviceWorkspace,
    canActivate: [authGuard],
    children: [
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
          breadcrumb: [
            { label: 'Dispositivos', routerLink: '/dispositivos' },
            { label: 'Agregar' },
          ],
        },
        loadComponent: () => import('./device-setup').then((m) => m.DeviceSetup),
      },
      {
        path: ':id',
        title: 'BotanIA · Detalle del dispositivo',
        data: {
          breadcrumb: [
            { label: 'Dispositivos', routerLink: '/dispositivos' },
            { label: 'Detalle' },
          ],
        },
        loadComponent: () => import('./device-detail').then((m) => m.DeviceDetail),
      },
    ],
  },
];
