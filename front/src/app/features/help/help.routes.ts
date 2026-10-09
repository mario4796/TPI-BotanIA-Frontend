import { Routes } from '@angular/router';

export const helpRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Centro de ayuda',
    loadComponent: () => import('./help').then((m) => m.Help),
  },
];
