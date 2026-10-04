import { Routes } from '@angular/router';

export const profileRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Mi perfil',
    data: { breadcrumb: [{ label: 'Mi perfil' }] },
    loadComponent: () => import('./profile').then((m) => m.Profile),
  },
];
