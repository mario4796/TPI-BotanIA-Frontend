import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../../features/auth/services/auth.store';

export const authGuard: CanActivateFn = (route, state) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  // Consultamos nuestro estado global reactivo
  if (authStore.isAuthenticated()) {
    return true; // Si tiene token, lo dejamos pasar a la ruta
  }

  // Si no está logueado, cancelamos la navegación y lo mandamos al login
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
