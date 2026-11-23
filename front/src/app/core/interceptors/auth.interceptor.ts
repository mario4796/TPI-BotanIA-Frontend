import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthStore } from '../../features/auth/services/auth.store';

function targetsApi(url: string): boolean {
  try {
    const path = new URL(url, 'http://localhost').pathname;
    return path === '/api' || path.startsWith('/api/');
  } catch {
    return url.startsWith('/api');
  }
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const isApiRequest = targetsApi(request.url);
  const isAuthRequest = /\/accounts\/(login|register|recover-password|reset-password)$/.test(request.url);
  const isCaregiverRequest = /\/caregiver(\/|$)/.test(request.url);

  if (isCaregiverRequest) {
    return next(request);
  }

  const authenticatedRequest = isApiRequest ? request.clone({ withCredentials: true }) : request;

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthRequest) {
        authStore.clearSession();
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    }),
  );
};
