import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../services/auth.service';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
  let authServiceMock: {
    recoverPassword: ReturnType<typeof vi.fn>;
  };

  function createComponent(): ForgotPassword {
    authServiceMock = {
      recoverPassword: vi.fn(() => of(void 0)),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: authServiceMock }],
    });

    return TestBed.runInInjectionContext(() => new ForgotPassword());
  }

  it('transitions to emailSent state and clears loading on success', () => {
    const component = createComponent();
    component.email = '  ana@botania.app  ';

    component.onSubmit();

    expect(authServiceMock.recoverPassword).toHaveBeenCalledWith('ana@botania.app');
    expect(component.isLoading()).toBe(false);
    expect(component.emailSent()).toBe(true);
    expect(component.sentToEmail()).toBe('ana@botania.app');
    expect(component.email).toBe('');
  });

  it('shows rate-limit message on 429 and resets loading', () => {
    const component = createComponent();
    authServiceMock.recoverPassword.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 429 })),
    );
    component.email = 'ana@botania.app';

    component.onSubmit();

    expect(component.isLoading()).toBe(false);
    expect(component.emailSent()).toBe(false);
    expect(component.errorMessage()).toContain('varios intentos');
  });
});
