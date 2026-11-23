import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  imports: [CommonModule, FormsModule, RouterLink],
  selector: 'app-forgot-password',
  styleUrl: './forgot-password.css',
  templateUrl: './forgot-password.html',
})
export class ForgotPassword {
  private readonly authService = inject(AuthService);

  email = '';
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly emailSent = signal<boolean>(false);
  readonly sentToEmail = signal<string>('');

  onSubmit(): void {
    const trimmedEmail = this.email.trim();
    if (!trimmedEmail || this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.authService.recoverPassword(trimmedEmail).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.sentToEmail.set(trimmedEmail);
        this.emailSent.set(true);
        this.email = '';
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        if (err instanceof HttpErrorResponse && err.status === 429) {
          this.errorMessage.set(
            'Realizaste varios intentos seguidos. Esperá unos minutos antes de volver a solicitar el enlace.',
          );
          return;
        }
        this.errorMessage.set(
          'Hubo un problema al procesar la solicitud. Intentá de nuevo más tarde.',
        );
      },
    });
  }

  resetForm(): void {
    this.emailSent.set(false);
    this.sentToEmail.set('');
    this.errorMessage.set('');
  }
}
