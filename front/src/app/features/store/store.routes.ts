import { Routes } from '@angular/router';

export const storeRoutes: Routes = [
  {
    path: 'tienda/checkout',
    title: 'BotanIA · Finalizar compra',
    data: { breadcrumb: [{ label: 'Tienda', routerLink: '/tienda' }, { label: 'Finalizar compra' }] },
    loadComponent: () => import('./checkout/checkout').then((m) => m.StoreCheckout),
  },
  {
    path: 'tienda/checkout/:status',
    title: 'BotanIA · Estado de la compra',
    data: { breadcrumb: [{ label: 'Tienda', routerLink: '/tienda' }, { label: 'Estado de la compra' }] },
    loadComponent: () =>
      import('./checkout/checkout-result').then((m) => m.StoreCheckoutResult),
  },
  {
    path: 'tienda',
    title: 'BotanIA · Tienda',
    data: { breadcrumb: [{ label: 'Tienda' }] },
    loadComponent: () => import('./catalog/store').then((m) => m.Store),
  },
  {
    path: 'compras',
    title: 'BotanIA · Mis compras',
    data: { breadcrumb: [{ label: 'Mis compras' }] },
    loadComponent: () => import('./purchases/purchases').then((m) => m.Purchases),
  },
  {
    path: 'producto/:id',
    title: 'BotanIA · Detalle del producto',
    data: {
      breadcrumb: [{ label: 'Tienda', routerLink: '/tienda' }, { label: 'Detalle del producto' }],
    },
    loadComponent: () => import('./product-detail/product-detail').then((m) => m.ProductDetail),
  },
];
