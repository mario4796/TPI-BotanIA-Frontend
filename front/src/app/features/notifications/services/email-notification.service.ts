import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { EmailTestResponse } from '../../profile/models/profile.model';

@Injectable({
  providedIn: 'root',
})
export class EmailNotificationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/email`;

  readonly isLoading = signal<boolean>(false);
  readonly statusMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  clearFeedback(): void {
    this.statusMessage.set(null);
    this.errorMessage.set(null);
  }

  async sendTestEmail(): Promise<EmailTestResponse> {
    this.isLoading.set(true);
    this.clearFeedback();

    try {
      const response = await firstValueFrom(
        this.http.post<EmailTestResponse>(`${this.apiUrl}/test`, {}, { withCredentials: true }),
      );

      if (response.success) {
        this.statusMessage.set(response.message);
      } else {
        this.errorMessage.set(response.message);
      }

      this.isLoading.set(false);
      return response;
    } catch (error: unknown) {
      const msg =
        error instanceof HttpErrorResponse && error.status === 429
          ? 'Enviaste varios correos de prueba seguidos. Esperá unos minutos antes de volver a intentar.'
          : 'No pudimos enviar el correo de prueba. Verificá tu conexión e intentá nuevamente.';
      this.errorMessage.set(msg);
      this.isLoading.set(false);
      return { success: false, message: msg };
    }
  }
}
