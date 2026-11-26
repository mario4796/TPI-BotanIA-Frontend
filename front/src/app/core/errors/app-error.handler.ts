import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, inject, Injectable, Injector, NgZone } from '@angular/core';
import { apiErrorMessage } from '../http/api-error';
import { UserNoticeService } from './user-notice.service';

@Injectable()
export class AppErrorHandler implements ErrorHandler {
  private readonly injector = inject(Injector);

  handleError(error: unknown): void {
    const cause = unwrap(error);
    console.error(cause);

    const message =
      cause instanceof HttpErrorResponse
        ? apiErrorMessage(cause)
        : isChunkLoad(cause)
          ? 'No pudimos cargar esta pantalla. Recargá la página e intentá de nuevo.'
          : 'Ocurrió un problema inesperado. Podés seguir usando BotanIA.';

    this.injector.get(NgZone).run(() => {
      this.injector.get(UserNoticeService).show(message);
    });
  }
}

function isChunkLoad(error: unknown): boolean {
  const message = error instanceof Error ? error.message : '';
  return /dynamically imported module|ChunkLoadError|module script failed/i.test(message);
}

function unwrap(error: unknown, depth = 0): unknown {
  if (depth > 4 || error == null || typeof error !== 'object') return error;
  if (error instanceof HttpErrorResponse) return error;

  if (error instanceof Error && error.cause) {
    const cause = unwrap(error.cause, depth + 1);
    if (cause instanceof HttpErrorResponse) return cause;
    return error;
  }

  if (error instanceof Error) return error;

  const record = error as { rejection?: unknown; cause?: unknown };
  if (record.rejection) return unwrap(record.rejection, depth + 1);
  if (record.cause) return unwrap(record.cause, depth + 1);
  return error;
}
