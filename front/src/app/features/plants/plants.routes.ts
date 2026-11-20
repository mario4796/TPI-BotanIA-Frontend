import { Routes } from '@angular/router';

export const plantsRoutes: Routes = [
  {
    path: 'plantas',
    title: 'BotanIA · Mis plantas',
    data: { breadcrumb: [{ label: 'Mis plantas' }] },
    loadComponent: () => import('./pages/catalog/catalog').then((m) => m.PlantCatalog),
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
    path: 'plantas/nueva',
    redirectTo: 'plantas/crear',
    pathMatch: 'full',
  },
  {
    path: 'plantas/metodo',
    redirectTo: 'plantas/crear',
    pathMatch: 'full',
  },
  {
    path: 'plantas/crear',
    title: 'BotanIA · Crear ficha de planta',
    data: {
      breadcrumb: [{ label: 'Mis plantas', routerLink: '/plantas' }, { label: 'Crear planta' }],
    },
    loadComponent: () => import('./pages/create-plant/create-plant').then((m) => m.CreatePlant),
  },
  {
    path: 'plantas/:id/plan-rescate',
    redirectTo: '/ficha/:id',
    pathMatch: 'full',
  },
  {
    path: 'plantas/:id/historial',
    title: 'BotanIA · Historial y Línea de Tiempo',
    data: {
      breadcrumb: [
        { label: 'Mis plantas', routerLink: '/plantas' },
        { label: 'Ficha de planta', routerLink: '/ficha/:id' },
        { label: 'Historial' },
      ],
    },
    loadComponent: () =>
      import('./pages/plant-timeline/plant-timeline').then((m) => m.PlantTimeline),
  },
  {
    path: 'ficha/:id/evaluaciones',
    title: 'BotanIA · Evaluaciones',
    data: {
      breadcrumb: [
        { label: 'Mis plantas', routerLink: '/plantas' },
        { label: 'Ficha de planta', routerLink: '/ficha/:id' },
        { label: 'Evaluaciones' },
      ],
    },
    loadComponent: () =>
      import('./pages/plant-evaluations/plant-evaluations').then((m) => m.PlantEvaluations),
  },
  {
    path: 'ficha/:id',
    title: 'BotanIA · Ficha de planta',
    data: {
      breadcrumb: [{ label: 'Mis plantas', routerLink: '/plantas' }, { label: 'Ficha de planta' }],
    },
    loadComponent: () => import('./pages/plant-detail/plant-detail').then((m) => m.PlantDetail),
  },
  {
    path: 'diagnostico',
    title: 'BotanIA · Diagnóstico Recreativo',
    data: {
      breadcrumb: [
        { label: 'Mis plantas', routerLink: '/plantas' },
        { label: 'Diagnóstico recreativo' },
      ],
    },
    loadComponent: () =>
      import('./pages/diagnosis/recreational-diagnosis').then((m) => m.RecreationalDiagnosis),
  },
  {
    path: 'intereses',
    title: 'BotanIA · Lista de interés',
    data: {
      breadcrumb: [{ label: 'Mis plantas', routerLink: '/plantas' }, { label: 'Intereses' }],
    },
    loadComponent: () => import('./pages/interests/interests').then((m) => m.Interests),
  },
  {
    path: 'intereses/:id',
    title: 'BotanIA · Detalle de interés',
    data: {
      breadcrumb: [{ label: 'Lista de interés', routerLink: '/intereses' }, { label: 'Detalle' }],
    },
    loadComponent: () =>
      import('./pages/interest-detail/interest-detail').then((m) => m.InterestDetail),
  },
];
