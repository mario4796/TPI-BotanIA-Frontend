import { Routes } from '@angular/router';

export const helpRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Terminos y Condiciones',
    loadComponent: () => import('./help').then((m) => m.Help),
  }
];
