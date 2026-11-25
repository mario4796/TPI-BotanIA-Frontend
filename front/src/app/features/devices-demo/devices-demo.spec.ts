import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthStore } from '../auth/services/auth.store';
import { DeviceStore } from '../devices/services/device.store';
import { devicesDemoRoutes } from './devices-demo.routes';
import { DevicesDemoData } from './devices-demo.data';
import { firstValueFrom } from 'rxjs';

// Exercise the actual device components against route-scoped simulation providers.
describe('Devices demo workspace', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dispositivos-demo', children: devicesDemoRoutes }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthStore, useValue: { currentUser: signal({ id: 'demo-user' }) } },
      ],
    });
  });
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    TestBed.resetTestingModule();
  });

  it('renders the real list, detail and setup without HTTP and keeps navigation in demo', async () => {
    const harness = await RouterTestingHarness.create('/dispositivos-demo');
    expect(harness.routeNativeElement?.textContent).toContain('Casa demo');
    expect(harness.routeNativeElement?.querySelectorAll('.device-row').length).toBe(3);
    const garden = harness.routeNativeElement?.querySelector(
      'a[href="/dispositivos-demo/demo-device-1"] .device-identity h3',
    );
    expect(garden?.textContent?.trim()).toBe('Jardín interior');
    expect(
      harness.routeNativeElement?.querySelector('.device-row')?.getAttribute('href'),
    ).toContain('/dispositivos-demo/');
    await harness.navigateByUrl('/dispositivos-demo/demo-device-1');
    expect(harness.routeNativeElement?.textContent).toContain('Jardín interior');
    expect(harness.routeNativeElement?.querySelector('.soil-card h3')?.textContent?.trim()).toBe(
      'Monstera',
    );
    await harness.navigateByUrl('/dispositivos-demo/agregar');
    expect(harness.routeNativeElement?.querySelector('.back-link')?.getAttribute('href')).toBe(
      '/dispositivos-demo',
    );
  });

  it('keeps settings, history and deletion local and restores sample data', async () => {
    const harness = await RouterTestingHarness.create('/dispositivos-demo');
    const injector = harness.routeDebugElement!.injector;
    const data = injector.get(DevicesDemoData);
    const store = injector.get(DeviceStore);
    const device = data.rows()[0];
    data
      .setSettings(device.id, {
        bootId: device.state!.bootId,
        epoch: 1,
        expectedRevision: 1,
        patch: { screenBrightness: 30 },
      })
      .subscribe();
    store.loadDetail(device.id);
    expect(
      store.devices().find((row) => row.id === device.id)!.state!.settings.screenBrightness,
    ).toBe(30);
    data
      .history(
        device.id,
        device.sensors[0].id,
        new Date(Date.now() - 86400000).toISOString(),
        new Date().toISOString(),
      )
      .subscribe((page) => expect(page.items.length).toBe(96));
    data.retire(device.id).subscribe();
    data.reset();
    expect(store.devices().length).toBe(3);
    expect(data.rows()[0].state!.settings.screenBrightness).toBe(80);
    data.scenario('sensor');
    expect(store.present(data.rows()[0]).sensorIssues).toContain('Temperatura');
  });

  it('renders watering controls and saves their simulated configuration without HTTP', async () => {
    const harness = await RouterTestingHarness.create('/dispositivos-demo/demo-device-1');
    const data = harness.routeDebugElement!.injector.get(DevicesDemoData);
    const settingsTab = Array.from(
      harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('.tabs button'),
    ).find((button) => button.textContent?.includes('Configuración'))!;
    settingsTab.click();
    harness.detectChanges();
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement!;
    expect(root.querySelector('#watering-mode')).not.toBeNull();
    expect(root.querySelector<HTMLFieldSetElement>('app-device-watering fieldset')?.disabled).toBe(
      false,
    );
    const mode = root.querySelector<HTMLSelectElement>('#watering-mode')!;
    mode.selectedIndex = 1;
    mode.dispatchEvent(new Event('change'));
    harness.detectChanges();
    root
      .querySelector<HTMLFormElement>('app-device-watering form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.detectChanges();
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(data.rows()[0].state!.settings.watering!.automatic).toBe(true);
    expect(data.rows()[0].state!.settings.revision).toBe(2);
    expect(root.querySelector('app-device-watering')!.textContent).not.toContain(
      'No llegó el estado actualizado',
    );
  });

  it('simulates manual completion, cooldown, retry and stop without hardware', async () => {
    const harness = await RouterTestingHarness.create('/dispositivos-demo');
    const data = harness.routeDebugElement!.injector.get(DevicesDemoData);
    const device = data.rows()[0];
    const request = { bootId: device.state!.bootId, epoch: 1, expectedRevision: 1 };
    await firstValueFrom(data.wateringCommand(device.id, 'start', { ...request, durationMs: 200 }));
    expect(data.rows()[0].state!.pump).toBe(true);
    // The real demo timer must reconcile completion and notify the shared store.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(data.rows()[0].state!.pump).toBe(false);
    expect(data.rows()[0].state!.watering!.status).toBe('completed');
    expect(data.rows()[0].state!.watering!.cooldownMs).toBe(120000);
    data.scenario('retry');
    expect(data.rows()[0].state!.watering!.retryAvailable).toBe(true);
    await firstValueFrom(data.wateringCommand(device.id, 'retry', request));
    expect(data.rows()[0].state!.pump).toBe(true);
    await firstValueFrom(data.wateringCommand(device.id, 'stop', request));
    expect(data.rows()[0].state!.pump).toBe(false);
    expect(data.rows()[0].state!.watering!.retryAvailable).toBe(false);
  });

  it('blocks low tank, offline and stale commands and disables an unassigned watering slot', async () => {
    const harness = await RouterTestingHarness.create('/dispositivos-demo');
    const data = harness.routeDebugElement!.injector.get(DevicesDemoData);
    const request = { bootId: 'demo-boot', epoch: 1, expectedRevision: 1, durationMs: 2000 };
    data.scenario('tank');
    await expect(
      firstValueFrom(data.wateringCommand('demo-device-1', 'retry', request)),
    ).rejects.toMatchObject({ status: 409 });
    data.scenario('offline');
    await expect(
      firstValueFrom(data.wateringCommand('demo-device-1', 'start', request)),
    ).rejects.toMatchObject({ status: 409 });
    data.reset();
    await expect(
      firstValueFrom(
        data.wateringCommand('demo-device-1', 'start', { ...request, expectedRevision: 0 }),
      ),
    ).rejects.toMatchObject({ status: 409 });
    await firstValueFrom(data.assign('demo-device-1', null, 0));
    const state = data.rows()[0].state!;
    expect(state.settings.enabled![0]).toBe(false);
    expect(state.settings.watering!.armed).toBe(false);
    expect(state.soil[0].percent).toBeNull();
    expect(state.watering!.retryAvailable).toBe(false);
  });

  it('simulates automatic pulses after three dry samples and resets the scenario cleanly', async () => {
    const harness = await RouterTestingHarness.create('/dispositivos-demo');
    const data = harness.routeDebugElement!.injector.get(DevicesDemoData);
    data.stop();
    vi.useFakeTimers();
    try {
      data.scenario('automatic');
      data.start();
      vi.advanceTimersByTime(2000);
      expect(data.rows()[0].state!.pump).toBe(false);
      vi.advanceTimersByTime(1000);
      expect(data.rows()[0].state!.pump).toBe(true);
      vi.advanceTimersByTime(2000);
      expect(data.rows()[0].state!.watering!.status).toBe('completed');
      data.reset();
      expect(data.rows()[0].state!.settings.watering!.automatic).toBe(false);
      expect(data.rows()[0].state!.watering!.cooldownMs).toBe(0);
    } finally {
      data.stop();
      vi.useRealTimers();
    }
  });
});
