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
    path: '',
    title: 'BotanIA · Panel general',
    loadComponent: () =>
      import('./layouts/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: 'inicio',
        title: 'BotanIA · Panel general',
        loadComponent: () =>
          import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'plantas',
        title: 'BotanIA · Crear ficha',
        loadComponent: () =>
          import('./pages/plants/create-plant').then((m) => m.CreatePlant),
      },
      {
        path: 'clima',
        title: 'BotanIA · Clima y cuidados',
        loadComponent: () =>
          import('./pages/climate/climate').then((m) => m.Climate),
      },
      {
        path: 'perfil',
        title: 'BotanIA · Mi perfil',
        loadComponent: () =>
          import('./pages/profile/profile').then((m) => m.Profile),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
