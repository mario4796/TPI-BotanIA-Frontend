import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { AuthStore } from '../../features/auth/services/auth.store';

export const roleGuard: CanActivateChildFn = (_route, state) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const path = state.url.split(/[?#]/, 1)[0];
  const isAdminRoute = path === '/admin' || path.startsWith('/admin/');

  if (authStore.isAdmin()) {
    return isAdminRoute || path.startsWith('/perfil') ? true : router.parseUrl('/admin');
  }

  return isAdminRoute ? router.parseUrl('/inicio') : true;
};
