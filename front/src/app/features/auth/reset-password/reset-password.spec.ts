import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../services/auth.service';
import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  let authServiceMock: {
    resetPassword: ReturnType<typeof vi.fn>;
  };

  function createComponent(tokenParam: string | null): ResetPassword {
    TestBed.resetTestingModule();
    authServiceMock = {
      resetPassword: vi.fn(() => of(void 0)),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(tokenParam ? { token: tokenParam } : {}),
            },
          },
        },
      ],
    });

    const component = TestBed.runInInjectionContext(() => new ResetPassword());
    component.ngOnInit();
    return component;
  }

  it('reads token from query params and submits matching strong password', () => {
    const component = createComponent('tok_123');
    component.newPassword.set('BotanIA#987!Segura');
    component.confirmPassword.set('BotanIA#987!Segura');

    component.onSubmit();

    expect(authServiceMock.resetPassword).toHaveBeenCalledWith({
      token: 'tok_123',
      newPassword: 'BotanIA#987!Segura',
      confirmPassword: 'BotanIA#987!Segura',
    });
    expect(component.success()).toBe(true);
    expect(component.newPassword()).toBe('');
  });

  it('blocks submit when token is missing', () => {
    const missingToken = createComponent(null);
    missingToken.onSubmit();
    expect(authServiceMock.resetPassword).not.toHaveBeenCalled();
    expect(missingToken.errorMessage()).toContain('incompleto');
  });

  it('blocks submit when passwords mismatch', () => {
    const mismatch = createComponent('tok_123');
    mismatch.newPassword.set('BotanIA#987!Segura');
    mismatch.confirmPassword.set('OtraClave#987!Segura');
    mismatch.onSubmit();
    expect(authServiceMock.resetPassword).not.toHaveBeenCalled();
    expect(mismatch.errorMessage()).toBe('Las contraseñas no coinciden.');
  });

  it('shows backend error message when token expired', () => {
    const component = createComponent('expired_tok');
    authServiceMock.resetPassword.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { mensaje: 'El enlace de recuperación es inválido o ya expiró.' },
          }),
      ),
    );
    component.newPassword.set('BotanIA#987!Segura');
    component.confirmPassword.set('BotanIA#987!Segura');

    component.onSubmit();

    expect(component.success()).toBe(false);
    expect(component.errorMessage()).toBe('El enlace de recuperación es inválido o ya expiró.');
  });
});
