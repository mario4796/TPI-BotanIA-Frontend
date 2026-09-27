import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'BotanIA · Dale espacio a lo que crece',
    loadComponent: () => import('./pages/landing/landing').then((m) => m.Landing),
  },
  { path: 'landing', redirectTo: '', pathMatch: 'full' },
  {
    path: 'dashboard',
    title: 'BotanIA · Dashboard',
    loadComponent: () =>
      import('./layouts/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
    ],
  },
  {
    path: 'plantas',
    title: 'BotanIA · Crear ficha',
    loadComponent: () =>
      import('./layouts/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pages/plants/create-plant').then((m) => m.CreatePlant),
      },
    ],
  },
];
