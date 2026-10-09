import { Routes } from '@angular/router';

export const termRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Terminos y Condiciones',
    loadComponent: () => import('./terms').then((m) => m.Terms),
  }
];
