import { Routes } from '@angular/router';

export const climateRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Clima y cuidados',
    data: { breadcrumb: [{ label: 'Clima y cuidados' }] },
    loadComponent: () => import('./climate').then((m) => m.Climate),
  },
];
