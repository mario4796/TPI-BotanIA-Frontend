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
      
      // --- TUS NUEVAS RUTAS ---
      {
        path: 'dispositivos',
        title: 'BotanIA · Dispositivos',
        loadComponent: () =>
          import('./pages/panel-dispositivos/panel-dispositivos').then((m) => m.PanelDispositivos),
      },
      {
        path: 'viveros',
        title: 'BotanIA · Viveros Cercanos',
        loadComponent: () =>
          import('./pages/viveros-cercanos/viveros-cercanos').then((m) => m.ViverosCercanos),
      }
      // ------------------------
      
    ],
  },
  { path: '**', redirectTo: '' },
];