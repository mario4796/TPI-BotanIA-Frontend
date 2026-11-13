import { computed, Injectable, signal } from '@angular/core';
import { AppUser } from '../models/auth.model';

const USER_KEY = 'botania.user';
const LEGACY_KEYS = ['token', 'user', 'botania.token'] as const;

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly userSignal = signal<AppUser | null>(this.loadUser());

  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.userSignal() !== null);
  readonly isPremium = computed(() => this.userSignal()?.planTier === 'premium');
  readonly isAdmin = computed(() => this.userSignal()?.role?.toLowerCase() === 'admin');

  setSession(user: AppUser, remember: boolean): void {
    this.clearStorage();
    this.userSignal.set(user);
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(USER_KEY, JSON.stringify(user));
  }

  updateUser(user: AppUser): void {
    const remember = localStorage.getItem(USER_KEY) !== null;
    this.userSignal.set(user);
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(USER_KEY, JSON.stringify(user));
  }

  clearSession(): void {
    this.userSignal.set(null);
    this.clearStorage();
  }

  private loadUser(): AppUser | null {
    this.clearLegacyTokens();
    const serializedUser = localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);
    if (!serializedUser) return null;

    try {
      const user: unknown = JSON.parse(serializedUser);
      if (this.isAppUser(user)) return user;
    } catch {
      // Un valor local corrupto no debe impedir el inicio de la aplicación.
    }

    this.clearStorage();
    return null;
  }

  private isAppUser(value: unknown): value is AppUser {
    if (typeof value !== 'object' || value === null) return false;
    const user = value as Partial<AppUser>;
    return (
      typeof user.id === 'string' &&
      typeof user.email === 'string' &&
      typeof user.displayName === 'string' &&
      (user.planTier === 'freemium' || user.planTier === 'premium') &&
      typeof user.timeZone === 'string'
    );
  }

  private clearStorage(): void {
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    this.clearLegacyTokens();
  }

  private clearLegacyTokens(): void {
    for (const key of LEGACY_KEYS) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  }
}
