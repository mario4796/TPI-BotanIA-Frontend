import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AppNotice } from './core/errors/app-notice';
import { ThemeService } from './core/services/theme/theme.service';

@Component({
  imports: [RouterOutlet, AppNotice],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);
  protected readonly title = signal('front');

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects),
        startWith(this.router.url),
        takeUntilDestroyed(),
      )
      .subscribe((url) => this.themeService.applyDarkOnlyRoute(this.isDarkOnlyRoute(url)));
  }

  private isDarkOnlyRoute(url: string): boolean {
    const path = url.split(/[?#]/)[0];
    return (
      path === '/' ||
      path === '/landing' ||
      path === '/login' ||
      path === '/register' ||
      path === '/recuperar-contraseña'
    );
  }
}
