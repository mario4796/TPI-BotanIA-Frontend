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
        title: 'BotanIA · Mis plantas',
        loadComponent: () =>
          import('./pages/plants/catalog').then((m) => m.PlantCatalog),
      },
      {
        path: 'plantas/nueva',
        title: 'BotanIA · Sumá una nueva planta',
        loadComponent: () =>
          import('./pages/plants/select-type/select-type').then((m) => m.SelectType),
      },
      {
        path: 'plantas/agregar',
        redirectTo: 'plantas/nueva',
        pathMatch: 'full',
      },
      {
        path: 'plantas/tipo',
        redirectTo: 'plantas/nueva',
        pathMatch: 'full',
      },
      {
        path: 'plantas/metodo',
        title: 'BotanIA · Método de identificación',
        loadComponent: () =>
          import('./pages/plants/select-method/select-method').then((m) => m.SelectMethod),
      },
      {
        path: 'plantas/crear',
        title: 'BotanIA · Crear ficha de planta',
        loadComponent: () =>
          import('./pages/plants/create-plant').then((m) => m.CreatePlant),
      },
      {
        path: 'diagnostico',
        title: 'BotanIA · Diagnóstico Recreativo',
        loadComponent: () =>
          import('./pages/plants/recreational-diagnosis/recreational-diagnosis').then(
            (m) => m.RecreationalDiagnosis,
          )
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
