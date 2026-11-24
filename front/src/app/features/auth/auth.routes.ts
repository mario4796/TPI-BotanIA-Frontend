import { Routes } from '@angular/router';

export const authRoutes: Routes = [
  {
    path: 'login',
    title: 'BotanIA · Iniciar sesión',
    loadComponent: () => import('./login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'BotanIA · Crear cuenta',
    loadComponent: () => import('./register/register').then((m) => m.Register),
  },
  {
    path: 'recuperar-contraseña',
    title: 'BotanIA · Recuperar contraseña',
    loadComponent: () => import('./forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'restablecer-contraseña',
    title: 'BotanIA · Restablecer contraseña',
    loadComponent: () => import('./reset-password/reset-password').then((m) => m.ResetPassword),
  },
];
