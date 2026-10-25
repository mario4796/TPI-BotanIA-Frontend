import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink, RouterModule } from '@angular/router';
import { DatePickerModule } from '@openng/optimus-ui/datepicker';
import { PasswordModule } from '@openng/optimus-ui/password';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { SelectModule } from '@openng/optimus-ui/select';
import { CheckboxModule } from '@openng/optimus-ui/checkbox';
import { RegisterRequest } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { TermsModalComponent } from '../../terms-modal/terms-modal';
import { PrivacyModalComponent } from '../../privacy-modal/privacy-modal';
import { CustomValidators } from '../../../utils/validators'
import { GeographyService } from '../../locations/services/geography.service';
import { Locality, Province } from '../../locations/models/location.model';
@Component({
  imports: [CommonModule, FormsModule, RouterLink, RouterModule, DatePickerModule, PasswordModule, InputTextModule, SelectModule, CheckboxModule, TermsModalComponent, PrivacyModalComponent],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly geography = inject(GeographyService);

  readonly isTermsModalOpen = signal(false);
  readonly isPrivacyModalOpen = signal(false);
  readonly showRealtimeWeatherLocation = false;
  readonly maxBirthDate = this.createMaxBirthDate();
  readonly provinces = signal<Province[]>([]);
  readonly localities = signal<Locality[]>([]);
  readonly geographyLoading = signal(false);
  readonly geographyError = signal(false);

  onTermsAcceptedFromModal(): void {
    this.updateField('termsAccepted', true);
  }

  onPrivacyAcceptedFromModal(): void {
    this.updateField('privacyAccepted', true);
  }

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
    privacyAccepted: false
  });

  readonly isLoading = signal(false);
  readonly hasAttemptedSubmit = signal(false);

  ngOnInit(): void {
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

  // Computed signals puros para validar cada campo en tiempo real
  readonly isEmailValid = computed(() => CustomValidators.isValidEmail(this.formData().email));
  readonly isPhoneValid = computed(() => CustomValidators.isValidPhone(this.formData().phone));
  readonly isBirthDateValid = computed(() => {
    const val = this.formData().birthDate;
    return CustomValidators.isValidBirthDate(val) && CustomValidators.isOlderThan10Years(val);
  });

  updateField(field: string, value: any) {
    this.formData.update(current => ({ ...current, [field]: value }));
  }

  onSubmit(form: NgForm): void {
    this.hasAttemptedSubmit.set(true);

    const data = this.formData();

    // Validar formulario general, emails, teléfono y edad mayor a 10 años
    if (
      form.invalid || 
      !this.isEmailValid() || 
      !this.isPhoneValid() || 
      !this.isBirthDateValid() ||
      data.password !== data.confirmPassword || 
      !data.termsAccepted || 
      !data.privacyAccepted
    ) {
      return;
    }

    this.isLoading.set(true);

    const request: RegisterRequest = {
      email: data.email,
      password: data.password,
      displayName: `${data.firstName} ${data.lastName}`.trim(),
      phone: data.phone.trim() || null,
      birthDate: data.birthDate ? this.formatDateIso(data.birthDate) : null,
      locationName: data.locationName.trim(),
      provinceId: data.province,
      localityId: data.city,
    };

    this.authService.register(request).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/login']);
      },
      error: (err: Error) => {
        console.error(err);
        this.isLoading.set(false);
      }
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
}
