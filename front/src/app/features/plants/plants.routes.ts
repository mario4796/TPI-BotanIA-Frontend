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
      breadcrumb: [
        { label: 'Mis plantas', routerLink: '/plantas' },
        { label: 'Nueva planta', routerLink: '/plantas/nueva' },
        { label: 'Crear ficha' },
      ],
    },
    loadComponent: () => import('./pages/create-plant/create-plant').then((m) => m.CreatePlant),
  },
  {
    path: 'plantas/jazmin-chino/plan-rescate',
    title: 'BotanIA · Plan de Sanación',
    data: {
      breadcrumb: [
        { label: 'Mis plantas', routerLink: '/plantas' },
        { label: 'Jazmín chino', routerLink: '/ficha/jazmin-chino' },
        { label: 'Plan de rescate' },
      ],
    },
    loadComponent: () =>
      import('./pages/emergency-plan/emergency-plan').then((m) => m.EmergencyPlan),
  },
  {
    path: 'plantas/jazmin-chino/historial',
    title: 'BotanIA · Historial y Línea de Tiempo',
    data: {
      breadcrumb: [
        { label: 'Mis plantas', routerLink: '/plantas' },
        { label: 'Jazmín chino', routerLink: '/ficha/jazmin-chino' },
        { label: 'Historial' },
      ],
    },
    loadComponent: () =>
      import('./pages/plant-timeline/plant-timeline').then((m) => m.PlantTimeline),
  },
  {
    path: 'ficha/:id',
    title: 'BotanIA · Ficha de planta',
    data: {
      breadcrumb: [{ label: 'Mis plantas', routerLink: '/plantas' }, { label: 'Ficha de planta' }],
    },
    loadComponent: () => import('./pages/plant-detail/ficha-oficial').then((m) => m.FichaOficial),
  },
  {
    path: 'diagnostico',
    title: 'BotanIA · Diagnóstico Recreativo',
    data: {
      breadcrumb: [{ label: 'Exploración botánica' }, { label: 'Diagnóstico recreativo' }],
    },
    loadComponent: () =>
      import('./pages/diagnosis/recreational-diagnosis').then((m) => m.RecreationalDiagnosis),
  },
];
