import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'BotanIA · Dale espacio a lo que crece',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
  },
  { path: 'landing', redirectTo: '', pathMatch: 'full' },
  {
    path: '',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.authRoutes),
  },
  {
    path: 'terminos-condiciones',
    loadChildren: () => import('./features/terms/terms.routes').then((m) => m.termRoutes),
  },
  {
    path: 'politica-privacidad',
    loadChildren: () => import('./features/privacy/privacy.routes').then((m) => m.privacyRoutes),
  },
  {
    path: 'modo-viaje/:token',
    title: 'BotanIA · Cuidado de Plantas',
    loadComponent: () =>
      import('./features/travel-mode/pages/caregiver-view/caregiver-view').then(
        (m) => m.CaregiverView,
      ),
  },
  {
    path: 'caregiver/:token',
    title: 'BotanIA · Cuidado de Plantas',
    loadComponent: () =>
      import('./features/travel-mode/pages/caregiver-view/caregiver-view').then(
        (m) => m.CaregiverView,
      ),
  },
  {
    path: 'travel-mode/caregiver',
    title: 'BotanIA · Cuidado de Plantas',
    loadComponent: () =>
      import('./features/travel-mode/pages/caregiver-view/caregiver-view').then(
        (m) => m.CaregiverView,
      ),
  },
  {
    path: '',
    title: 'BotanIA · Panel general',
    loadComponent: () => import('./layouts/app-shell/app-shell').then((m) => m.AppShell),
    canActivate: [authGuard],
    canActivateChild: [roleGuard],
    children: [
      {
        path: 'inicio',
        title: 'BotanIA · Panel general',
        data: { breadcrumb: [{ label: 'Inicio' }] },
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'plan/checkout/:status',
        title: 'BotanIA · Plan Premium',
        data: { breadcrumb: [{ label: 'Plan Premium' }] },
        loadComponent: () =>
          import('./core/plans/subscription-result/subscription-result').then(
            (m) => m.SubscriptionResult,
          ),
      },
      {
        path: 'admin',
        children: [
          {
            path: '',
            pathMatch: 'full',
            title: 'BotanIA · Administración',
            data: { breadcrumb: [{ label: 'Administración' }] },
            loadComponent: () =>
              import('./features/admin/admin-dashboard').then((m) => m.AdminDashboard),
          },
          {
            path: 'usuarios',
            title: 'BotanIA · Usuarios',
            data: {
              breadcrumb: [
                { label: 'Administración', routerLink: '/admin' },
                { label: 'Usuarios' },
              ],
            },
            loadComponent: () => import('./features/admin/admin-users').then((m) => m.AdminUsers),
          },
          {
            path: 'consumos',
            title: 'BotanIA · Consumos de API',
            data: {
              breadcrumb: [
                { label: 'Administración', routerLink: '/admin' },
                { label: 'Consumos de API' },
              ],
            },
            loadComponent: () =>
              import('./features/admin/admin-api-usage').then((m) => m.AdminApiUsage),
          },
        ],
      },
      {
        path: '',
        loadChildren: () => import('./features/plants/plants.routes').then((m) => m.plantsRoutes),
      },
      {
        path: 'dispositivos',
        loadChildren: () =>
          import('./features/devices/devices.routes').then((m) => m.devicesRoutes),
      },
      {
        path: 'dispositivos-demo',
        loadChildren: () =>
          import('./features/devices-demo/devices-demo.routes').then((m) => m.devicesDemoRoutes),
      },
      {
        path: 'viveros',
        loadChildren: () =>
          import('./features/nurseries/nurseries.routes').then((m) => m.nurseriesRoutes),
      },
      {
        path: 'clima',
        loadChildren: () =>
          import('./features/climate/climate.routes').then((m) => m.climateRoutes),
      },
      {
        path: 'clima-demo',
        loadChildren: () =>
          import('./features/climate-demo/climate.routes').then((m) => m.climateRoutes),
      },
      {
        path: 'perfil',
        loadChildren: () =>
          import('./features/profile/profile.routes').then((m) => m.profileRoutes),
      },
      {
        path: '',
        loadChildren: () => import('./features/store/store.routes').then((m) => m.storeRoutes),
      },
      {
        path: '',
        loadChildren: () =>
          import('./features/purchases/purchases.routes').then((m) => m.purchasesRoutes),
      },
      {
        path: 'ayuda',
        data: { breadcrumb: [{ label: 'Ayuda' }] },
        loadChildren: () => import('./features/help/help.routes').then((m) => m.helpRoutes),
      },
    ],
  },
  {
    path: '**',
    title: 'BotanIA · Página no encontrada',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
