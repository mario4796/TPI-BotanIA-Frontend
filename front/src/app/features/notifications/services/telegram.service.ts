import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  TelegramLinkResponse,
  TelegramTestResponse,
} from '../../profile/models/profile.model';

@Injectable({
  providedIn: 'root',
})
export class TelegramService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/telegram`;

  readonly isLoading = signal<boolean>(false);
  readonly statusMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly pendingLink = signal<TelegramLinkResponse | null>(null);

  clearFeedback(): void {
    this.statusMessage.set(null);
    this.errorMessage.set(null);
  }

  async generateLink(): Promise<TelegramLinkResponse | null> {
    this.isLoading.set(true);
    this.clearFeedback();

    try {
      const response = await firstValueFrom(
        this.http.post<TelegramLinkResponse>(`${this.apiUrl}/link`, {}, { withCredentials: true }),
      );
      this.pendingLink.set(response);
      this.isLoading.set(false);
      return response;
    } catch {
      this.errorMessage.set('No pudimos generar el código de vinculación para Telegram.');
      this.isLoading.set(false);
      return null;
    }
  }

  async unlink(): Promise<boolean> {
    this.isLoading.set(true);
    this.clearFeedback();

    try {
      await firstValueFrom(
        this.http.delete(`${this.apiUrl}/link`, { withCredentials: true }),
      );
      this.pendingLink.set(null);
      this.statusMessage.set('Desvinculamos tu bot de Telegram.');
      this.isLoading.set(false);
      return true;
    } catch {
      this.errorMessage.set('No pudimos desvincular tu bot de Telegram.');
      this.isLoading.set(false);
      return false;
    }
  }

  async sendTestMessage(): Promise<TelegramTestResponse> {
    this.isLoading.set(true);
    this.clearFeedback();

    try {
      const response = await firstValueFrom(
        this.http.post<TelegramTestResponse>(`${this.apiUrl}/test`, {}, { withCredentials: true }),
      );

      if (response.success) {
        this.statusMessage.set(response.message);
      } else {
        this.errorMessage.set(response.message);
      }

      this.isLoading.set(false);
      return response;
    } catch {
      const msg = 'No pudimos enviar el mensaje de prueba a Telegram. Verificá tu conexión y vinculación.';
      this.errorMessage.set(msg);
      this.isLoading.set(false);
      return { success: false, message: msg };
    }
  }
}
