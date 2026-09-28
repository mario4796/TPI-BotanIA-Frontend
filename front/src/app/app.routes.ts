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
        path: 'plantas/jazmin-chino/plan-rescate',
        title: 'BotanIA · Plan de Sanación',
        data: {
          breadcrumb: 'Mis plantas / Jazmín Chino / Plan de Rescate Crítico',
        },
        loadComponent: () =>
          import('./pages/plants/emergency-plan').then((m) => m.EmergencyPlan),
      },
      {
        path: 'plantas/jazmin-chino/historial',
        title: 'BotanIA · Historial y Línea de Tiempo',
        data: {
          breadcrumb: 'Mis plantas / Jazmín Chino / Historial y Línea de Tiempo',
        },
        loadComponent: () =>
          import('./pages/plants/plant-timeline').then((m) => m.PlantTimeline),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
