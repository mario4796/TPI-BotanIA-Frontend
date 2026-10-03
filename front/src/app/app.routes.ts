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
    path: 'login',
    title: 'BotanIA · Iniciar sesión',
    loadComponent: () => import('./pages/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'BotanIA · Crear cuenta',
    loadComponent: () => import('./pages/auth/register/register').then((m) => m.Register),
  },
  {
    path: 'recuperar-contraseña',
    title: 'BotanIA · Recuperar contraseña',
    loadComponent: () =>
      import('./pages/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: '',
    title: 'BotanIA · Panel general',
    loadComponent: () => import('./layouts/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: 'inicio',
        title: 'BotanIA · Panel general',
        data: { breadcrumb: [{ label: 'Inicio' }] },
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'plantas',
        title: 'BotanIA · Mis plantas',
        data: { breadcrumb: [{ label: 'Mis plantas' }] },
        loadComponent: () => import('./pages/plants/catalog').then((m) => m.PlantCatalog),
      },
      {
        path: 'plantas/nueva',
        title: 'BotanIA · Sumá una nueva planta',
        data: {
          breadcrumb: [{ label: 'Mis plantas', routerLink: '/plantas' }, { label: 'Nueva planta' }],
        },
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
        data: {
          breadcrumb: [
            { label: 'Mis plantas', routerLink: '/plantas' },
            { label: 'Nueva planta', routerLink: '/plantas/nueva' },
            { label: 'Método de identificación' },
          ],
        },
        loadComponent: () =>
          import('./pages/plants/select-method/select-method').then((m) => m.SelectMethod),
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
        loadComponent: () => import('./pages/plants/create-plant').then((m) => m.CreatePlant),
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
        loadComponent: () => import('./pages/plants/emergency-plan').then((m) => m.EmergencyPlan),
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
        loadComponent: () => import('./pages/plants/plant-timeline').then((m) => m.PlantTimeline),
      },
      {
        path: 'ficha-provisoria',
        title: 'BotanIA · Ficha provisoria',
        data: {
          breadcrumb: [
            { label: 'Mis plantas', routerLink: '/plantas' },
            { label: 'Ficha provisoria' },
          ],
        },
        loadComponent: () =>
          import('./pages/ficha-provisoria/ficha-provisoria').then((m) => m.FichaProvisoria),
      },
      {
        path: 'ficha/:id',
        title: 'BotanIA · Ficha de planta',
        data: {
          breadcrumb: [
            { label: 'Mis plantas', routerLink: '/plantas' },
            { label: 'Ficha de planta' },
          ],
        },
        loadComponent: () =>
          import('./pages/ficha-oficial/ficha-oficial').then((m) => m.FichaOficial),
      },
      {
        path: 'diagnostico',
        title: 'BotanIA · Diagnóstico Recreativo',
        data: {
          breadcrumb: [{ label: 'Exploración botánica' }, { label: 'Diagnóstico recreativo' }],
        },
        loadComponent: () =>
          import('./pages/plants/recreational-diagnosis/recreational-diagnosis').then(
            (m) => m.RecreationalDiagnosis,
          ),
      },
      {
        path: 'dispositivos',
        title: 'BotanIA · Dispositivos',
        data: { breadcrumb: [{ label: 'Dispositivos' }] },
        loadComponent: () =>
          import('./pages/panel-dispositivos/panel-dispositivos').then((m) => m.PanelDispositivos),
      },
      {
        path: 'viveros',
        title: 'BotanIA · Viveros Cercanos',
        data: { breadcrumb: [{ label: 'Viveros cercanos' }] },
        loadComponent: () =>
          import('./pages/viveros-cercanos/viveros-cercanos').then((m) => m.ViverosCercanos),
      },
      {
        path: 'clima',
        title: 'BotanIA · Clima y cuidados',
        data: { breadcrumb: [{ label: 'Clima y cuidados' }] },
        loadComponent: () => import('./pages/climate/climate').then((m) => m.Climate),
      },
      {
        path: 'perfil',
        title: 'BotanIA · Mi perfil',
        data: { breadcrumb: [{ label: 'Mi perfil' }] },
        loadComponent: () => import('./pages/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'tienda',
        title: 'BotanIA · Tienda',
        data: { breadcrumb: [{ label: 'Tienda' }] },
        loadComponent: () => import('./pages/store/catalog/store').then((m) => m.Store),
      },
      {
        path: 'producto',
        title: 'BotanIA · Detalle del producto',
        data: {
          breadcrumb: [
            { label: 'Tienda', routerLink: '/tienda' },
            { label: 'Detalle del producto' },
          ],
        },
        loadComponent: () =>
          import('./pages/store/product-detail/product-detail').then((m) => m.ProductDetail),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
