import { Routes } from '@angular/router';

export const nurseriesRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Viveros Cercanos',
    data: { breadcrumb: [{ label: 'Viveros cercanos' }] },
    loadComponent: () => import('./viveros-cercanos').then((m) => m.ViverosCercanos),
  },
];
