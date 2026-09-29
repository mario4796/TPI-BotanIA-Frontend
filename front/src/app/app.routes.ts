import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'landing',
    title: 'BotanIA · Dale espacio a lo que crece',
    loadComponent: () => import('./pages/landing/landing').then((m) => m.Landing),
  },
  {
    path: '',
    title: 'BotanIA · Panel general',
    loadComponent: () =>
      import('./layouts/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: '',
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
        path: 'ficha-provisoria',
        title: 'BotanIA · Ficha provisoria',
        loadComponent: () =>
          import('./pages/ficha-provisoria/ficha-provisoria').then((m) => m.FichaProvisoria),
      },
      {
        path: 'ficha/:id',
        title: 'BotanIA · Ficha de planta',
        loadComponent: () =>
          import('./pages/ficha-oficial/ficha-oficial').then((m) => m.FichaOficial),

      }

    ],
  },
  { path: '**', redirectTo: '' },
];
