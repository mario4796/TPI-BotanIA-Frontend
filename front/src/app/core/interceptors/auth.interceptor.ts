import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthStore } from '../../features/auth/auth.store';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Inyectamos nuestro store global para leer el token actual
  const authStore = inject(AuthStore);
  const token = authStore.token();

  if (token) {
    // Si hay token, clonamos la petición original y le agregamos el header
    const clonedReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return next(clonedReq);
  }

  // Si no hay token (ej. peticiones de login/registro), la petición sigue su curso normal
  return next(req);
};