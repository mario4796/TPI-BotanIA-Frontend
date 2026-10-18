import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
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
      error: (err: Error) => {
        console.error(err);
        this.isLoading = false;
        this.errorMessage = 'Hubo un problema al procesar la solicitud. Intentá de nuevo más tarde.';
      }
    });
  }
 }
