import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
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
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  onSubmit(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Llama al método que definimos antes en AuthService
    this.authService.recoverPassword(this.email).subscribe({
      next: () => {
        this.isLoading = false;
        this.successMessage = 'Si el correo está registrado, te enviamos un enlace para recuperar tu cuenta.';
        this.email = ''; // Limpiamos el input
      },
      error: (err: unknown) => {
        this.isLoading = false;
        if (err instanceof HttpErrorResponse && err.status === 429) {
          this.errorMessage = 'Realizaste varios intentos seguidos. Esperá unos minutos antes de volver a solicitar el enlace.';
          return;
        }
        this.errorMessage = 'Hubo un problema al procesar la solicitud. Intentá de nuevo más tarde.';
      }
    });
  }
 }
