import { Injectable, signal, computed } from '@angular/core';
import { AppUser } from './auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthStore {
  // Inicializamos leyendo el storage por si el usuario recarga la página
  private readonly tokenSignal = signal<string | null>(
    localStorage.getItem('token') || sessionStorage.getItem('token')
  );
  
  private readonly userSignal = signal<AppUser | null>(this.loadUserFromStorage());

  // Señales de solo lectura para que los componentes se suscriban sin poder modificarlas
  readonly token = this.tokenSignal.asReadonly();
  readonly currentUser = this.userSignal.asReadonly();
  
  // Valores derivados computados automáticamente
  readonly isAuthenticated = computed(() => !!this.tokenSignal());
  readonly isPremium = computed(() => this.userSignal()?.planTier === 'premium');

  /**
   * Guarda la sesión después de un login/registro exitoso.
   */
  setSession(token: string, user: AppUser, remember: boolean): void {
    this.tokenSignal.set(token);
    this.userSignal.set(user);

    const storage = remember ? localStorage : sessionStorage;
    storage.setItem('token', token);
    storage.setItem('user', JSON.stringify(user));
  }

  /**
   * Limpia la sesión.
   */
  clearSession(): void {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('user');
  }

  private loadUserFromStorage(): AppUser | null {
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }
}