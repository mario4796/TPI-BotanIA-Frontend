import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from '../../app.routes';
import { Garden } from '../../services/garden';
import { Landing } from './landing';

describe('Landing', () => {
  it('opens directly without instantiating the backend garden service or sidebar', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: Garden,
          useFactory: () => {
            throw new Error('Landing must not load garden data');
          },
        },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/landing', Landing);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Dale espacio');
    expect(harness.routeNativeElement?.querySelector('.sidebar')).toBeNull();
    expect(harness.routeNativeElement?.querySelector('#planes')).not.toBeNull();
    expect(harness.routeNativeElement?.querySelector('.hero-actions .landing-button')?.getAttribute('href')).toBe('/register');
    expect(
      Array.from(harness.routeNativeElement?.querySelectorAll('#planes .plan-card .landing-button') ?? []).map(
        (button) => button.getAttribute('href'),
      ),
    ).toEqual(['/register', '/register']);
  });

  it('opens the mobile navigation and closes it when choosing a section', async () => {
    TestBed.configureTestingModule({ imports: [Landing], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Landing);
    await fixture.whenStable();
    const toggle: HTMLButtonElement = fixture.nativeElement.querySelector('.menu-toggle');
    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.nativeElement.querySelector('nav').classList.contains('is-open')).toBe(true);
    const section: HTMLAnchorElement = fixture.nativeElement.querySelector('nav a');
    section.addEventListener('click', (event) => event.preventDefault());
    section.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps the IoT store inactive and scrolls to the top from the logo', async () => {
    TestBed.configureTestingModule({ imports: [Landing], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Landing);
    await fixture.whenStable();
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    const store = fixture.nativeElement.querySelector('.nav-disabled');
    expect(store.textContent.trim()).toBe('Tienda IoT');
    expect(store.closest('a')).toBeNull();

    fixture.nativeElement.querySelector('.landing-header .landing-brand').click();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    scrollTo.mockRestore();
  });
});
