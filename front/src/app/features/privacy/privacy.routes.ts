import { Routes } from '@angular/router';

export const privacyRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Terminos y Condiciones',
    loadComponent: () => import('./privacy').then((m) => m.Privacy),
  }
];
