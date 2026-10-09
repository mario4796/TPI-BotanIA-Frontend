import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink, RouterModule } from '@angular/router';
import { RegisterRequest } from '../auth.model';
import { AuthService } from '../auth.service';
import { AuthStore } from '../auth.store';
import { TermsModalComponent } from '../../terms-modal/terms-modal';
import { PrivacyModalComponent } from '../../privacy-modal/privacy-modal';

@Component({
  imports: [CommonModule, FormsModule, RouterLink, RouterModule, TermsModalComponent, PrivacyModalComponent],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly authStore = inject(AuthStore);

  // Signals para controlar los modales legales
  readonly isTermsModalOpen = signal(false);
  readonly isPrivacyModalOpen = signal(false);

  onTermsAcceptedFromModal(): void {
    this.updateField('termsAccepted', true);
  }

  onPrivacyAcceptedFromModal(): void {
    this.updateField('privacyAccepted', true);
  }

  // Estado reactivo moderno con Signals
  readonly formData = signal({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    birthDate: '',
    province: '',
    city: '',
    password: '',
    confirmPassword: '',
    termsAccepted: false,
    privacyAccepted: false
  });

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly hasAttemptedSubmit = signal(false);

  // Método para actualizar los campos individualmente desde la plantilla si es necesario
  updateField(field: string, value: any) {
    this.formData.update(current => ({ ...current, [field]: value }));
  }

  onSubmit(form: NgForm): void {
    this.hasAttemptedSubmit.set(true);
    this.errorMessage.set('');

    const data = this.formData();

    if (!data.termsAccepted || !data.privacyAccepted) {
      return;
    }

    if (form.invalid) {
      this.errorMessage.set('Por favor, completá todos los campos obligatorios.');
      return;
    }

    if (data.password !== data.confirmPassword) {
      this.errorMessage.set('Las contraseñas no coinciden.');
      return;
    }

    this.isLoading.set(true);

    const request: RegisterRequest = {
      email: data.email,
      password: data.password,
      displayName: `${data.firstName} ${data.lastName}`.trim()
    };

    this.authService.register(request).subscribe({
      next: (response) => {
        this.authStore.setSession(response.token, response.user, false);
        this.isLoading.set(false);
        this.router.navigate(['/inicio']);
      },
      error: (err: Error) => {
        console.error(err);
        this.errorMessage.set('Hubo un error al crear la cuenta. Intentá de nuevo.');
        this.isLoading.set(false);
      }
    });
  }
}