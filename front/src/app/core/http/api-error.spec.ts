import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from './api-error';

describe('apiErrorMessage', () => {
  it('translates a lost connection', () => {
    expect(apiErrorMessage(new HttpErrorResponse({ status: 0 }))).toContain('conexión');
  });

  it('translates an expired session', () => {
    expect(apiErrorMessage(new HttpErrorResponse({ status: 401 }))).toContain('sesión');
  });

  it('uses the backend detail for a business error', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { detail: 'Ese dispositivo ya está vinculado.' },
    });

    expect(apiErrorMessage(error)).toBe('Ese dispositivo ya está vinculado.');
  });

  it('uses the first validation message and skips the generic title', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        title: 'One or more validation errors occurred.',
        errors: { Name: ['El nombre es obligatorio.'] },
      },
    });

    expect(apiErrorMessage(error)).toBe('El nombre es obligatorio.');
  });

  it('explains a forbidden response without a detail', () => {
    expect(apiErrorMessage(new HttpErrorResponse({ status: 403 }))).toContain('permiso');
  });

  it('translates a server failure', () => {
    expect(apiErrorMessage(new HttpErrorResponse({ status: 503 }))).toContain('no está disponible');
  });

  it('keeps the caller fallback when the response has no usable text', () => {
    expect(
      apiErrorMessage(new HttpErrorResponse({ status: 404 }), 'No encontramos el producto.'),
    ).toBe('No encontramos el producto.');
  });
});
