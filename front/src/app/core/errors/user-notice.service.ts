import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class UserNoticeService {
  private readonly messageState = signal<string | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  readonly message = this.messageState.asReadonly();

  show(message: string): void {
    const text = message.trim();
    if (!text) return;

    this.messageState.set(text);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.dismiss(), 6000);
  }

  dismiss(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    this.messageState.set(null);
  }
}
