import { Routes } from '@angular/router';

export const climateRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Clima y cuidados · Demo',
    data: { breadcrumb: [{ label: 'Clima y cuidados · Demo' }] },
    loadComponent: () => import('./climate').then((m) => m.ClimateDemo),
  },
];
