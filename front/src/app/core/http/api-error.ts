import { HttpErrorResponse } from '@angular/common/http';

const DEFAULT_MESSAGE = 'No pudimos completar la operación. Intentá nuevamente.';

const GENERIC_TITLES = new Set([
  'Bad Request',
  'Unauthorized',
  'Forbidden',
  'Not Found',
  'Conflict',
  'Unprocessable Entity',
  'One or more validation errors occurred.',
]);

export function apiErrorMessage(error: unknown, fallback = DEFAULT_MESSAGE): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;

  if (error.status === 0) {
    return 'No pudimos comunicarnos con BotanIA. Revisá tu conexión e intentá nuevamente.';
  }
  if (error.status === 401) return 'Tu sesión venció. Volvé a iniciar sesión.';
  if (error.status === 429) {
    return 'Hubo varios intentos seguidos. Esperá un minuto y volvé a probar.';
  }
  if (error.status >= 500) {
    return 'El servicio no está disponible en este momento. Intentá nuevamente.';
  }

  const detail = problemText(error);
  if (detail) return detail;
  if (error.status === 403) return 'No tenés permiso para hacer esto.';
  return fallback;
}

function problemText(error: HttpErrorResponse): string | null {
  const body = bodyOf(error);
  if (typeof body === 'string') return body;
  if (!body || typeof body !== 'object') return null;

  const record = body as {
    detail?: unknown;
    title?: unknown;
    message?: unknown;
    errors?: unknown;
  };

  if (typeof record.detail === 'string' && record.detail.trim()) return record.detail.trim();

  const validation = firstValidationMessage(record.errors);
  if (validation) return validation;

  if (typeof record.message === 'string' && record.message.trim()) return record.message.trim();

  if (typeof record.title === 'string') {
    const title = record.title.trim();
    if (title && !GENERIC_TITLES.has(title)) return title;
  }

  return null;
}

function firstValidationMessage(errors: unknown): string | null {
  if (!errors || typeof errors !== 'object') return null;

  for (const value of Object.values(errors)) {
    const messages = Array.isArray(value) ? value : [value];
    const message = messages.find(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    );
    if (message) return message.trim();
  }

  return null;
}

function bodyOf(error: HttpErrorResponse): unknown {
  const raw = error.error;
  if (typeof raw !== 'string') return raw;

  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('<')) return null;
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed) as unknown;
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}
