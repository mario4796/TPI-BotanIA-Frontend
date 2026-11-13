import { Routes } from '@angular/router';


export const purchasesRoutes: Routes = [
  {
    path: 'compras',
    title: 'BotanIA · Mis compras',
    data: { breadcrumb: [{ label: 'Mis compras' }] },
    loadComponent: () => import('../purchases/purchases').then((m) => m.Purchases),
  },
];
