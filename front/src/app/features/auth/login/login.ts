import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { LoginRequest } from '../auth.model';
import { AuthStore } from '../auth.store';

@Component({
  imports: [CommonModule, FormsModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly authStore = inject(AuthStore);
  // Estado local para los inputs[cite: 2]
  formData = {
    email: '',
    password: '',
    rememberMe: false
  };

  isLoading = false;
  errorMessage = '';

  onSubmit(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const request: LoginRequest = {
      email: this.formData.email,
      password: this.formData.password
    };

    this.authService.login(request).subscribe({
      next: (response) => {
        // Delegamos el guardado de los tokens y el estado al Store global
        this.authStore.setSession(response.token, response.user, this.formData.rememberMe);
        
        this.isLoading = false;
        // Redirección a la vista principal tras autenticarse
        this.router.navigate(['/inicio']);
      },
      error: (err: Error) => {
        console.error(err);
        this.errorMessage = 'Credenciales incorrectas. Verificá tu email y contraseña.';
        this.isLoading = false;
      }
    });
  }
}
