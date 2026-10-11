import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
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

  formData = {
    email: '',
    password: '',
    rememberMe: false
  };

  isLoading = false;
  errorMessage = '';
  showPassword = false;
  submitted = false;

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(form: NgForm): void {
    this.submitted = true;

    if (form.invalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    
    const request: LoginRequest = {
      email: this.formData.email,
      password: this.formData.password
    };

    this.authService.login(request).subscribe({
      next: (response) => {
        this.authStore.setSession(response.token, response.user, this.formData.rememberMe);
        this.isLoading = false;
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