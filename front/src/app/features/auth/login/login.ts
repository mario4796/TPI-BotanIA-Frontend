import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CheckboxModule } from '@openng/optimus-ui/checkbox';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { PasswordModule } from '@openng/optimus-ui/password';
import gsap from 'gsap';
import { LoginRequest } from '../models/auth.model';
import { AuthService } from '../services/auth.service';
import { AuthStore } from '../services/auth.store';

@Component({
  imports: [CommonModule, FormsModule, RouterLink, InputTextModule, PasswordModule, CheckboxModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authStore = inject(AuthStore);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private gsapCtx?: gsap.Context;
  private navigating = false;

  formData = {
    email: '',
    password: '',
    rememberMe: false,
  };

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly accountSuspended = signal(false);
  submitted = false;

  constructor() {
    afterNextRender(() => {
      this.gsapCtx = gsap.context(() => {
        gsap.from('.overlay-panel', {
          x: -40,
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
    }
  }

  ngOnDestroy(): void {
    this.gsapCtx?.revert();
  }

  goToRegister(event: Event): void {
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
      x: -32,
      opacity: 0,
      duration: 0.28,
      ease: 'power2.in',
      onComplete: () => {
        void this.router.navigate(['/register']);
      },
    });
  }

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
        const destination =
          response.user.role?.toLowerCase() === 'admin' ? '/admin' : this.safeReturnUrl(returnUrl);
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