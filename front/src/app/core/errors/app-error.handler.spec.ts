import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppErrorHandler } from './app-error.handler';
import { UserNoticeService } from './user-notice.service';

describe('AppErrorHandler', () => {
  let handler: ErrorHandler;
  let notices: UserNoticeService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useClass: AppErrorHandler }],
    });
    handler = TestBed.inject(ErrorHandler);
    notices = TestBed.inject(UserNoticeService);
    notices.dismiss();
  });

  afterEach(() => notices.dismiss());

  it('shows a friendly notice for an unexpected error', () => {
    handler.handleError(new Error('boom'));

    expect(notices.message()).toContain('problema inesperado');
  });

  it('shows the translated HTTP message when nobody else handled the response', () => {
    handler.handleError(new HttpErrorResponse({ status: 0 }));

    expect(notices.message()).toContain('conexión');
  });

  it('asks to reload when a screen chunk fails to load', () => {
    handler.handleError(new Error('Failed to fetch dynamically imported module'));

    expect(notices.message()).toContain('Recargá la página');
  });
});
