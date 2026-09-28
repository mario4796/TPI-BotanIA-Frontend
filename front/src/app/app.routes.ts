import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'landing',
    title: 'BotanIA · Dale espacio a lo que crece',
    loadComponent: () => import('./pages/landing/landing').then((m) => m.Landing),
  },
  {
    path: 'login',
    title: 'BotanIA · Iniciar sesión',
    loadComponent: () =>
      import('./pages/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'BotanIA · Crear cuenta',
    loadComponent: () =>
      import('./pages/auth/register/register').then((m) => m.Register),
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
        path: 'tienda',
        title: 'BotanIA · Tienda',
        loadComponent: () =>
          import('./pages/store/catalog/store').then((m) => m.Store),
      },
      {
        path: 'producto',
        title: 'BotanIA · Tienda',
        loadComponent: () =>
          import('./pages/store/product-detail/product-detail').then((m) => m.ProductDetail),
      },
      
    ],
  },
  { path: '**', redirectTo: '' },
];
