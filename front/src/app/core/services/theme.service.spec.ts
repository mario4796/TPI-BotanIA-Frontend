import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.remove('theme-changing');
    TestBed.resetTestingModule();
  });

  it('starts in dark mode when there is no saved preference', () => {
    const service = TestBed.inject(ThemeService);

    expect(service.theme()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('restores the saved light mode', () => {
    localStorage.setItem('botania-theme', 'light');

    const service = TestBed.inject(ThemeService);

    expect(service.theme()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('toggles the theme and persists it', () => {
    const service = TestBed.inject(ThemeService);

    service.toggle();

    expect(service.theme()).toBe('light');
    expect(localStorage.getItem('botania-theme')).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  it('forces dark mode on public routes without replacing the saved preference', () => {
    localStorage.setItem('botania-theme', 'light');
    const service = TestBed.inject(ThemeService);

    service.applyDarkOnlyRoute(true);

    expect(service.theme()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('botania-theme')).toBe('light');

    service.applyDarkOnlyRoute(false);

    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});
