import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CustomValidators } from '../../../utils/validators';
import { AuthService } from '../services/auth.service';

@Component({
  imports: [CommonModule, FormsModule, RouterLink],
  selector: 'app-reset-password',
  styleUrl: './reset-password.css',
  templateUrl: './reset-password.html',
})
export class ResetPassword implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly token = signal<string>('');
  readonly newPassword = signal<string>('');
  readonly confirmPassword = signal<string>('');
  readonly showPassword = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly hasAttemptedSubmit = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly success = signal<boolean>(false);

  readonly passwordStrength = computed(() =>
    CustomValidators.getPasswordStrength(this.newPassword()),
  );
  readonly passwordErrorMessage = computed(() =>
    CustomValidators.getPasswordErrorMessage(this.newPassword()),
  );
  readonly passwordsMatch = computed(
    () =>
      this.newPassword().length > 0 &&
      this.newPassword() === this.confirmPassword(),
  );

  ngOnInit(): void {
    const queryToken = this.route.snapshot.queryParamMap.get('token') ?? '';
    this.token.set(queryToken.trim());
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  onSubmit(): void {
    this.hasAttemptedSubmit.set(true);
    this.errorMessage.set('');

    if (!this.token()) {
      this.errorMessage.set('El enlace de recuperación está incompleto o es inválido.');
      return;
    }

    if (this.passwordErrorMessage()) {
      this.errorMessage.set(this.passwordErrorMessage());
      return;
    }

    if (!this.passwordsMatch()) {
      this.errorMessage.set('Las contraseñas no coinciden.');
      return;
    }

    this.isLoading.set(true);
    this.authService
      .resetPassword({
        token: this.token(),
        newPassword: this.newPassword(),
        confirmPassword: this.confirmPassword(),
      })
      .subscribe({
        next: () => {
          this.isLoading.set(false);
          this.success.set(true);
          this.newPassword.set('');
          this.confirmPassword.set('');
        },
        error: (err: unknown) => {
          this.isLoading.set(false);
          if (err instanceof HttpErrorResponse) {
            if (err.status === 429) {
              this.errorMessage.set(
                'Realizaste demasiados intentos seguidos. Esperá unos minutos antes de volver a intentar.',
              );
              return;
            }
            const backendMessage = err.error?.mensaje;
            if (typeof backendMessage === 'string' && backendMessage.trim()) {
              this.errorMessage.set(backendMessage);
              return;
            }
          }
          this.errorMessage.set(
            'No pudimos actualizar tu contraseña. Solicitá un nuevo enlace e intentá nuevamente.',
          );
        },
      });
  }
}
