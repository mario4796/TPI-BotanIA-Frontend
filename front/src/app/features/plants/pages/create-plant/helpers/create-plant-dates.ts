import { HttpErrorResponse } from '@angular/common/http';

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function formatDateOnly(value: Date | string): string | undefined {
  if (!value) return undefined;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return undefined;
    return toIsoDateString(value);
  }

  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : toIsoDateString(parsed);
}

export function formatDateForDisplay(value: Date | string): string {
  if (!value) return 'Sin fecha';

  const parts = extractDateParts(value);
  if (!parts) return 'Sin fecha';

  return `${parts.day} de ${MONTHS[parts.month]} de ${parts.year}`;
}

export function formatCreatePlantError(error?: HttpErrorResponse): string {
  const validationErrors = error?.error?.errors as Record<string, string[] | string> | undefined;
  const validationDetail = validationErrors
    ? Object.entries(validationErrors)
        .flatMap(([field, messages]) => {
          const values = Array.isArray(messages) ? messages : [messages];
          return values.map((message) => `${field}: ${message}`);
        })
        .join(' ')
    : '';

  const detail = validationDetail || error?.error?.detail || error?.error?.title;
  return typeof detail === 'string' ? detail : 'No se pudo guardar la ficha. Probá de nuevo.';
}

export function formatAnalysisError(
  error: unknown,
  fallbackMessage = 'No se pudo analizar la imagen. Volvé a intentarlo.',
): string {
  if (error instanceof HttpErrorResponse) {
    const detail = error.error?.detail;
    const title = error.error?.title;

    if (typeof detail === 'string') return detail;
    if (typeof title === 'string') return title;
    if (error.status === 0) {
      return 'No se pudo conectar con BotanIA. Verificá que el backend esté iniciado.';
    }
  }
  return fallbackMessage;
}

function toIsoDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function extractDateParts(value: Date | string): { day: number; month: number; year: number } | null {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return { day: value.getDate(), month: value.getMonth(), year: value.getFullYear() };
  }

  const trimmed = value.trim();
  const isoDate = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDate) {
    return { year: Number(isoDate[1]), month: Number(isoDate[2]) - 1, day: Number(isoDate[3]) };
  }

  const localizedDate = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (localizedDate) {
    return { day: Number(localizedDate[1]), month: Number(localizedDate[2]) - 1, year: Number(localizedDate[3]) };
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return { day: parsed.getDate(), month: parsed.getMonth(), year: parsed.getFullYear() };
}
