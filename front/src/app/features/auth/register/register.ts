import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink, RouterModule } from '@angular/router';
import { CheckboxModule } from '@openng/optimus-ui/checkbox';
import { DatePickerModule } from '@openng/optimus-ui/datepicker';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { PasswordModule } from '@openng/optimus-ui/password';
import { SelectModule } from '@openng/optimus-ui/select';
import gsap from 'gsap';
import { CustomValidators } from '../../../utils/validators';
import { Locality, Province } from '../../locations/models/location.model';
import { GeographyService } from '../../locations/services/geography.service';
import { PrivacyModalComponent } from '../../privacy-modal/privacy-modal';
import { TermsModalComponent } from '../../terms-modal/terms-modal';
import { RegisterRequest } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { AuthStore } from '../services/auth.store';

type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong';

interface PasswordStrength {
  level: PasswordStrengthLevel;
  score: number;
  percentage: number;
  label: string;
}

@Component({
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RouterModule,
    DatePickerModule,
    PasswordModule,
    InputTextModule,
    SelectModule,
    CheckboxModule,
    TermsModalComponent,
    PrivacyModalComponent,
  ],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly geography = inject(GeographyService);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private gsapCtx?: gsap.Context;
  private navigating = false;

  readonly isTermsModalOpen = signal(false);
  readonly isPrivacyModalOpen = signal(false);
  readonly showRealtimeWeatherLocation = false;
  readonly maxBirthDate = this.createMaxBirthDate();
  readonly provinces = signal<Province[]>([]);
  readonly localities = signal<Locality[]>([]);
  readonly geographyLoading = signal(false);
  readonly geographyError = signal(false);

  readonly formData = signal({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    birthDate: null as Date | null,
    province: '',
    city: '',
    locationName: 'Casa',
    password: '',
    confirmPassword: '',
    termsAccepted: false,
    privacyAccepted: false,
  });

  readonly isLoading = signal(false);
  readonly hasAttemptedSubmit = signal(false);
  readonly registrationError = signal('');

  readonly isEmailValid = computed(() => CustomValidators.isValidEmail(this.formData().email));
  readonly isPhoneValid = computed(() => CustomValidators.isValidPhone(this.formData().phone));
  readonly passwordStrength = computed(() => this.getPasswordStrength(this.formData().password));
  readonly passwordErrorMessage = computed(() =>
    this.getPasswordErrorMessage(this.formData().password),
  );
  readonly isBirthDateValid = computed(() => {
    const val = this.formData().birthDate;
    return CustomValidators.isValidBirthDate(val) && CustomValidators.isOlderThan10Years(val);
  });

  constructor() {
    afterNextRender(() => {
      this.gsapCtx = gsap.context(() => {
        gsap.from('.overlay-panel', {
          x: 40,
          opacity: 0,
          duration: 0.55,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
        gsap.from('.form-box > :not(.submit-btn):not(.switch-text)', {
          y: 16,
          opacity: 0,
          duration: 0.45,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      }, this.hostRef.nativeElement);
    });
  }

  ngOnInit(): void {
    if (this.authStore.isAuthenticated()) {
      const dest = this.authStore.isAdmin() ? '/admin' : '/inicio';
      void this.router.navigateByUrl(dest);
      return;
    }

    this.geographyLoading.set(true);
    this.geography.getProvinces().subscribe({
      next: (provinces) => {
        this.provinces.set(provinces);
        this.geographyLoading.set(false);
      },
      error: () => {
        this.geographyError.set(true);
        this.geographyLoading.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.gsapCtx?.revert();
  }

  goToLogin(event: Event): void {
    event.preventDefault();
    if (this.navigating) return;
    this.navigating = true;
    const root = this.hostRef.nativeElement;
    gsap.to(root.querySelectorAll('.form-box > :not(.submit-btn):not(.switch-text)'), {
      y: -10,
      opacity: 0,
      duration: 0.22,
      ease: 'power2.in',
    });
    gsap.to(root.querySelector('.overlay-panel'), {
      x: 32,
      opacity: 0,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => {
        void this.router.navigate(['/login']);
      },
    });
  }

  onTermsAcceptedFromModal(): void {
    this.updateField('termsAccepted', true);
  }

  onPrivacyAcceptedFromModal(): void {
    this.updateField('privacyAccepted', true);
  }

  onProvinceChange(provinceId: string): void {
    this.formData.update((current) => ({ ...current, province: provinceId, city: '' }));
    this.localities.set([]);
    if (!provinceId) return;
    this.geographyLoading.set(true);
    this.geography.getLocalities(provinceId).subscribe({
      next: (localities) => {
        this.localities.set(localities);
        this.geographyLoading.set(false);
      },
      error: () => {
        this.geographyError.set(true);
        this.geographyLoading.set(false);
      },
    });
  }

  updateField(field: string, value: unknown): void {
    if (field === 'email') {
      this.registrationError.set('');
    }
    this.formData.update((current) => ({ ...current, [field]: value }));
  }

  onSubmit(form: NgForm): void {
    this.hasAttemptedSubmit.set(true);
    const data = this.formData();
    if (
      form.invalid ||
      !this.isEmailValid() ||
      !this.isPhoneValid() ||
      !this.isBirthDateValid() ||
      this.passwordStrength().level !== 'strong' ||
      data.password !== data.confirmPassword ||
      !data.termsAccepted ||
      !data.privacyAccepted
    ) {
      return;
    }

    this.isLoading.set(true);
    this.registrationError.set('');
    const request: RegisterRequest = {
      email: data.email,
      password: data.password,
      confirmPassword: data.confirmPassword,
      displayName: `${data.firstName} ${data.lastName}`.trim(),
      phone: data.phone.trim() || null,
      birthDate: data.birthDate ? this.formatDateIso(data.birthDate) : null,
      locationName: data.locationName.trim(),
      provinceId: data.province,
      localityId: data.city,
    };

    this.authService.register(request).subscribe({
      next: (response) => {
        this.isLoading.set(false);
        const destination =
          response?.user?.role?.toLowerCase() === 'admin' ? '/admin' : '/inicio';
        void this.router.navigateByUrl(destination);
      },
      error: (err: unknown) => {
        this.isLoading.set(false);
        if (err instanceof HttpErrorResponse && (err.status === 400 || err.status === 409)) {
          const message = err.error?.mensaje;
          if (typeof message === 'string' && /correo electrónico.*registrado/i.test(message)) {
            this.registrationError.set('El correo electrónico ya está en uso. Probá con otro.');
            return;
          }
        }
        console.error('No se pudo completar el registro:', err);
        this.registrationError.set('No pudimos crear la cuenta. Reintentá.');
      },
    });
  }

  private formatDateIso(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private createMaxBirthDate(): Date {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 10);
    return date;
  }

  private getPasswordStrength(password: string): PasswordStrength {
    if (!password) {
      return { level: 'empty', score: 0, percentage: 0, label: 'Sin evaluar' };
    }
    const hasLowercase = /[a-záéíóúñ]/.test(password);
    const hasUppercase = /[A-ZÁÉÍÓÚÑ]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSymbol = /[^A-Za-zÁÉÍÓÚÑáéíóúñ\d\s]/.test(password);
    const hasCommonPattern = this.hasCommonPasswordPattern(password);
    const hasRequiredCharacters = hasLowercase && hasUppercase && hasNumber && hasSymbol;

    let score = password.length >= 16 ? 3 : password.length >= 12 ? 2 : password.length >= 8 ? 1 : 0;
    score += hasLowercase && hasUppercase ? 1 : 0;
    score += hasNumber ? 1 : 0;
    score += hasSymbol ? 1 : 0;
    if (hasCommonPattern) {
      score = Math.min(score, 1);
    }
    if (score >= 5 && password.length >= 12 && hasRequiredCharacters && !hasCommonPattern) {
      return { level: 'strong', score, percentage: 100, label: 'Alta' };
    }
    if (score >= 3) {
      return { level: 'medium', score, percentage: 60, label: 'Media' };
    }
    return { level: 'weak', score, percentage: 30, label: 'Débil' };
  }

  private getPasswordErrorMessage(password: string): string {
    if (!password) {
      return '';
    }
    const missingRequirements: string[] = [];
    if (password.length < 12) missingRequirements.push('12 caracteres como mínimo');
    if (!/[a-záéíóúñ]/.test(password)) missingRequirements.push('una minúscula');
    if (!/[A-ZÁÉÍÓÚÑ]/.test(password)) missingRequirements.push('una mayúscula');
    if (!/\d/.test(password)) missingRequirements.push('un número');
    if (!/[^A-Za-zÁÉÍÓÚÑáéíóúñ\d\s]/.test(password)) missingRequirements.push('un símbolo');
    if (this.hasCommonPasswordPattern(password)) {
      missingRequirements.push('evitar patrones comunes o repeticiones');
    }
    return missingRequirements.length
      ? `La contraseña necesita ${missingRequirements.join(', ')}.`
      : '';
  }

  private hasCommonPasswordPattern(password: string): boolean {
    const normalized = password
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    return (
      /password|contrasena|qwerty|admin|welcome|letmein/.test(normalized) ||
      /(?:0123|1234|2345|3456|4567|5678|6789|abcd|qwer)/.test(normalized) ||
      /(.)\1{2,}/.test(normalized)
    );
  }
}