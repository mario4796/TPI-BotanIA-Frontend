import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterModule } from '@angular/router';
import { RegisterRequest } from '../auth.model';
import { AuthService } from '../auth.service';
import { AuthStore } from '../auth.store';

@Component({
  imports: [CommonModule, FormsModule, RouterLink, RouterModule],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly authStore = inject(AuthStore);

  // Estado local para enlazar con ngModel[cite: 2]
  formData = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    birthDate: '',
    province: '',
    city: '',
    password: '',
    confirmPassword: ''
  };

  isLoading = false;
  errorMessage = '';

  onSubmit(): void {
    // Validación básica de presentación
    if (this.formData.password !== this.formData.confirmPassword) {
      this.errorMessage = 'Las contraseñas no coinciden.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    // Mapeamos los datos del formulario al contrato esperado por el backend[cite: 3]
    const request: RegisterRequest = {
      email: this.formData.email,
      password: this.formData.password,
      displayName: `${this.formData.firstName} ${this.formData.lastName}`.trim()
    };

    this.authService.register(request).subscribe({
      next: (response) => {
        // Guardamos la sesión (pasamos 'false' porque en el registro no hay checkbox de "recordarme")
        this.authStore.setSession(response.token, response.user, false);

        this.isLoading = false;
        this.router.navigate(['/inicio']);
      },
      error: (err: Error) => {
        console.error(err);
        this.errorMessage = 'Hubo un error al crear la cuenta. Intentá de nuevo.';
        this.isLoading = false;
      }
    });
  }
}
