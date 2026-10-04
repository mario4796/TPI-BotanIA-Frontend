import { Routes } from '@angular/router';

export const storeRoutes: Routes = [
  {
    path: 'tienda',
    title: 'BotanIA · Tienda',
    data: { breadcrumb: [{ label: 'Tienda' }] },
    loadComponent: () => import('./catalog/store').then((m) => m.Store),
  },
  {
    path: 'producto',
    title: 'BotanIA · Detalle del producto',
    data: {
      breadcrumb: [{ label: 'Tienda', routerLink: '/tienda' }, { label: 'Detalle del producto' }],
    },
    loadComponent: () => import('./product-detail/product-detail').then((m) => m.ProductDetail),
  },
];
