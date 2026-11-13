import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LoginRequest } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { AuthStore } from '../services/auth.store';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { PasswordModule } from '@openng/optimus-ui/password';
import { CheckboxModule } from '@openng/optimus-ui/checkbox';

@Component({
  imports: [CommonModule, FormsModule, RouterLink, InputTextModule, PasswordModule, CheckboxModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authStore = inject(AuthStore);

  formData = {
    email: '',
    password: '',
    rememberMe: false,
  };

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly accountSuspended = signal(false);
  submitted = false;

  onSubmit(form: NgForm): void {
    this.submitted = true;

    if (form.invalid) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.accountSuspended.set(false);

    const request: LoginRequest = {
      email: this.formData.email,
      password: this.formData.password,
      rememberMe: this.formData.rememberMe,
    };

    this.authService.login(request).subscribe({
      next: (response) => {
        this.authStore.setSession(response.user, this.formData.rememberMe);
        this.isLoading.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destination = response.user.role?.toLowerCase() === 'admin'
          ? '/admin'
          : this.safeReturnUrl(returnUrl);
        void this.router.navigateByUrl(destination);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        if (err instanceof HttpErrorResponse && err.status === 403) {
          this.accountSuspended.set(true);
          this.errorMessage.set(
            'Tu cuenta ha sido suspendida. Comunicate con nuestro equipo de soporte.',
          );
          return;
        }
        if (err instanceof HttpErrorResponse && err.status === 401) {
          this.errorMessage.set('Credenciales incorrectas. Verificá tu email y contraseña.');
          return;
        }
        if (err instanceof HttpErrorResponse && err.status === 0) {
          this.errorMessage.set(
            'No pudimos conectar con el servidor. Revisá que el backend esté en marcha.',
          );
          return;
        }
        this.errorMessage.set('No pudimos iniciar sesión. Reintentá.');
      },
    });
  }

  private safeReturnUrl(returnUrl: string | null): string {
    return returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/inicio';
  }
}
