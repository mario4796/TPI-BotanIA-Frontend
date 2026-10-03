import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';

export type Theme = 'dark' | 'light';

const THEME_STORAGE_KEY = 'botania-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly selectedTheme = signal<Theme>(this.readStoredTheme());
  private transitionTimer: ReturnType<typeof setTimeout> | undefined;

  readonly theme = this.selectedTheme.asReadonly();
  readonly isDark = computed(() => this.selectedTheme() === 'dark');

  constructor() {
    this.applyTheme(this.selectedTheme());
  }

  toggle(): void {
    this.startThemeTransition();
    this.setTheme(this.isDark() ? 'light' : 'dark');
  }

  setTheme(theme: Theme): void {
    this.selectedTheme.set(theme);
    this.applyTheme(theme);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // El tema sigue funcionando durante la sesión aunque el almacenamiento no esté disponible.
    }
  }

  applyDarkOnlyRoute(forceDark: boolean): void {
    this.applyTheme(forceDark ? 'dark' : this.selectedTheme());
  }

  private readStoredTheme(): Theme {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }

  private applyTheme(theme: Theme): void {
    this.document.documentElement.dataset['theme'] = theme;
    this.document.documentElement.style.colorScheme = theme;
  }

  private startThemeTransition(): void {
    const root = this.document.documentElement;
    root.classList.add('theme-changing');
    clearTimeout(this.transitionTimer);
    this.transitionTimer = setTimeout(() => root.classList.remove('theme-changing'), 240);
  }
}
