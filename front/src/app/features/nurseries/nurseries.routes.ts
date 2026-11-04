import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';

export const nurseriesRoutes: Routes = [
  {
    path: '',
    title: 'BotanIA · Viveros Cercanos',
    canActivate: [authGuard],
    data: { breadcrumb: [{ label: 'Viveros cercanos' }] },
    loadComponent: () => import('./nurseries').then((m) => m.Nurseries),
  },
];
