import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../../features/auth/services/auth.store';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor with cookie authentication', () => {
  const navigate = vi.fn();
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authStore: AuthStore;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    navigate.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate, url: '/plantas' } },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    authStore = TestBed.inject(AuthStore);
  });

  afterEach(() => httpTesting.verify());

  it('enables credentials for backend requests without adding Authorization', () => {
    http.get(`${environment.apiUrl}/plants`).subscribe();

    const request = httpTesting.expectOne(`${environment.apiUrl}/plants`);
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('clears the local profile and redirects after a 401 response', () => {
    authStore.setSession(
      {
        id: 'user-id',
        email: 'user@botania.test',
        displayName: 'Usuario BotanIA',
        planTier: 'freemium',
        timeZone: 'America/Argentina/Buenos_Aires',
      },
      false,
    );

    http.get(`${environment.apiUrl}/plants`).subscribe({ error: () => undefined });
    httpTesting
      .expectOne(`${environment.apiUrl}/plants`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(authStore.currentUser()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/plantas' },
    });
  });

  it('does not add credentials or redirect on 401 for caregiver requests', () => {
    http.get(`${environment.apiUrl}/caregiver/abc-123/garden`).subscribe({ error: () => undefined });

    const request = httpTesting.expectOne(`${environment.apiUrl}/caregiver/abc-123/garden`);
    expect(request.request.withCredentials).toBe(false);
    request.flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(navigate).not.toHaveBeenCalled();
  });

  it('does not redirect on 401 from reset-password endpoint', () => {
    http.post(`${environment.apiUrl}/accounts/reset-password`, {}).subscribe({ error: () => undefined });
    httpTesting
      .expectOne(`${environment.apiUrl}/accounts/reset-password`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(navigate).not.toHaveBeenCalled();
  });
});
