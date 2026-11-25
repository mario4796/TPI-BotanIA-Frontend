import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { DeviceMonitor } from './device-monitor';
import { fixtureDevice } from './models/device.fixture';
import { DeviceDto, DeviceSettingsResult, DeviceState, sensorIssues } from './models/device.model';
import { DeviceApiService } from './services/device-api.service';

function reportedState(): DeviceState {
  return {
    bootId: 'boot-1',
    settings: {
      epoch: 7,
      revision: 3,
      ledBrightness: 20,
      logoBrightness: 20,
      screenBrightness: 70,
      logoColor: 0x00bca8,
      logoEffect: 1,
      buzzer: true,
      dimSec: 60,
      names: ['Albahaca A', 'Albahaca B', 'Albahaca C', 'Albahaca D'],
    },
    configurationAt: new Date().toISOString(),
    telemetryAt: new Date().toISOString(),
    soil: Array.from({ length: 4 }, (_, channel) => ({
      channel,
      name: `Planta ${channel}`,
      raw: 2000,
      calibrated: true,
      valid: true,
      percent: channel + 40,
    })),
    tankPercent: 70,
    distanceCm: 12,
    service: false,
    pump: false,
    pumpReason: 'manual',
    persistenceFault: false,
  };
}
describe('DeviceMonitor', () => {
  let confirmation: Subject<DeviceSettingsResult>;
  let api: { setSettings: ReturnType<typeof vi.fn> };
  beforeEach(async () => {
    confirmation = new Subject();
    api = { setSettings: vi.fn(() => confirmation) };
    await TestBed.configureTestingModule({
      imports: [DeviceMonitor],
      providers: [{ provide: DeviceApiService, useValue: api }],
    }).compileComponents();
  });
  function create(state = reportedState(), mode = 'overview') {
    const fixture = TestBed.createComponent(DeviceMonitor);
    const device: DeviceDto = fixtureDevice({ status: 'online', state });
    fixture.componentRef.setInput('device', device);
    fixture.componentRef.setInput('mode', mode);
    fixture.detectChanges();
    return { fixture, device, panel: fixture.componentInstance };
  }
  it('shows four distinct readings and the calibrated tank', () => {
    const { fixture } = create();
    expect(fixture.nativeElement.querySelectorAll('.soil-card')).toHaveLength(4);
    expect(fixture.nativeElement.textContent).toContain('Albahaca D');
    expect(fixture.nativeElement.textContent).toContain('43 %');
    expect(fixture.nativeElement.querySelector('.tank-card').textContent).toContain('70 %');
  });
  it('keeps unassigned channels silent and hides values until activation is confirmed', () => {
    const state = reportedState();
    state.settings.enabled = [false, false, false, false];
    const { fixture, panel, device } = create(state);
    expect(panel.channels().every((s) => s.percent === null)).toBe(true);
    expect(sensorIssues(device, Date.now())).toEqual([]);
    fixture.componentRef.setInput('device', {
      ...device,
      assignments: [{ channel: 2, plantId: 'mint', plantName: 'Menta' }],
    });
    fixture.detectChanges();
    expect(panel.channels()[2].status).toContain('pendiente');
    fixture.componentRef.setInput('device', {
      ...device,
      assignments: [{ channel: 2, plantId: 'mint', plantName: 'Menta' }],
      state: { ...state, settings: { ...state.settings, enabled: [false, false, true, false] } },
    });
    fixture.detectChanges();
    expect(panel.channels()[2].percent).toBe(42);
    expect(panel.channels()[0].status).toContain('Sin asignar');
    fixture.componentRef.setInput('device', {
      ...device,
      state: { ...state, settings: { ...state.settings, enabled: [false, false, true, false] } },
      assignments: [],
    });
    fixture.detectChanges();
    expect(panel.channels().every((s) => s.percent === null)).toBe(true);
    expect(sensorIssues({ ...device, assignments: [] }, Date.now())).toEqual([]);
  });
  it('requires confirmation to mute and keeps the current value when cancelled', () => {
    const { panel, fixture } = create(reportedState(), 'settings');
    const event = new MouseEvent('click', { cancelable: true });
    panel.confirmSoundDisable(event);
    fixture.detectChanges();
    expect(event.defaultPrevented).toBe(true);
    expect(panel.muteOpen()).toBe(true);
    expect(panel.draft.buzzer).toBe(true);
    panel.closeMute();
    fixture.detectChanges();
    expect(panel.draft.buzzer).toBe(true);
    panel.confirmSoundDisable(new MouseEvent('click', { cancelable: true }));
    panel.closeMute(true);
    fixture.detectChanges();
    expect(panel.draft.buzzer).toBe(false);
    expect(api.setSettings).not.toHaveBeenCalled();
  });
  it('binds the actual form controls to the reported settings', async () => {
    const { fixture } = create(reportedState(), 'settings');
    await fixture.whenStable();
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect((host.querySelector('#led-device') as HTMLInputElement).value).toBe('20');
    expect((host.querySelector('#logo-device') as HTMLInputElement).value).toBe('20');
    expect(
      (host.querySelector('#effect-device') as HTMLSelectElement).selectedOptions[0].textContent,
    ).toBe('Color fijo');
    expect((host.querySelector('#color-device') as HTMLInputElement).value).toBe('#00bca8');
    expect((host.querySelector('#dim-device') as HTMLInputElement).value).toBe('60');
    expect((host.querySelector('#sound-device') as HTMLInputElement).checked).toBe(true);
  });
  it('hides stale and invalid samples instead of presenting old percentages as live', () => {
    const state = reportedState();
    state.soil[0] = { ...state.soil[0], valid: false, percent: null };
    const { panel, fixture, device } = create(state);
    expect(panel.channels()[0].percent).toBeNull();
    expect(panel.channels()[1].percent).toBe(41);
    fixture.componentRef.setInput('device', {
      ...device,
      state: { ...state, telemetryAt: new Date(Date.now() - 20000).toISOString() },
    });
    fixture.detectChanges();
    expect(panel.channels().every((s) => s.percent === null)).toBe(true);
    expect(fixture.nativeElement.querySelector('.tank-card').textContent).not.toContain('70 %');
  });
  it('updates clean controls from LCD reports but preserves edits and blocks conflicts', () => {
    const { panel, fixture, device } = create(reportedState(), 'settings');
    const next = {
      ...device.state!,
      settings: { ...device.state!.settings, revision: 4, screenBrightness: 80 },
    };
    fixture.componentRef.setInput('device', { ...device, state: next });
    fixture.detectChanges();
    expect(panel.draft.screenBrightness).toBe(80);
    panel.draft.screenBrightness = 90;
    panel.changed();
    const latest = { ...next, settings: { ...next.settings, revision: 5, buzzer: false } };
    fixture.componentRef.setInput('device', { ...device, state: latest });
    fixture.detectChanges();
    expect(panel.draft.screenBrightness).toBe(90);
    expect(panel.conflict()).toBe(true);
    panel.apply();
    expect(api.setSettings).not.toHaveBeenCalled();
    panel.reload();
    expect(panel.draft.buzzer).toBe(false);
    expect(panel.dirty()).toBe(false);
  });
  it('sends only changed fields with the original revision and waits for ACK', () => {
    const { panel, fixture } = create(reportedState(), 'settings');
    panel.draft.ledBrightness = 0;
    panel.draft.buzzer = false;
    panel.changed();
    panel.apply();
    expect(api.setSettings).toHaveBeenCalledWith('device-1', {
      bootId: 'boot-1',
      epoch: 7,
      expectedRevision: 3,
      patch: { ledBrightness: 0, buzzer: false },
    });
    expect(panel.saving()).toBe(true);
    expect(panel.message()).toBeNull();
    expect(panel.state()!.settings.buzzer).toBe(true);
    confirmation.next({ id: 'command-1', epoch: 7, revision: 4 });
    fixture.detectChanges();
    expect(panel.saving()).toBe(false);
    expect(panel.message()).toContain('confirmó');
    // Device state is authoritative; the HTTP response never changes its reported settings.
    expect(panel.state()!.settings.revision).toBe(3);
  });
  it('never submits while service is active or fresh telemetry is missing', () => {
    const service = reportedState();
    service.service = true;
    const { panel, fixture, device } = create(service, 'settings');
    panel.draft.buzzer = false;
    panel.changed();
    panel.apply();
    expect(api.setSettings).not.toHaveBeenCalled();
    fixture.componentRef.setInput('device', {
      ...device,
      state: { ...service, service: false, telemetryAt: null },
    });
    fixture.detectChanges();
    panel.apply();
    expect(api.setSettings).not.toHaveBeenCalled();
  });
  it('includes every soil channel and the tank in equipment warnings', () => {
    const state = reportedState();
    const device = fixtureDevice({ state });
    expect(sensorIssues(device, Date.now())).toEqual([]);
    state.soil[3] = { ...state.soil[3], calibrated: false, valid: false, percent: null };
    state.tankPercent = null;
    expect(sensorIssues(device, Date.now())).toEqual(['Albahaca D', 'Depósito']);
    state.telemetryAt = new Date(Date.now() - 20000).toISOString();
    expect(sensorIssues(device, Date.now())).toEqual(['Esperando lecturas de plantas y depósito']);
  });
  it('does not apply an old acknowledgement to a different device after navigation', () => {
    const { panel, fixture, device } = create(reportedState(), 'settings');
    panel.draft.buzzer = false;
    panel.changed();
    panel.apply();
    fixture.componentRef.setInput('device', {
      ...device,
      id: 'other',
      state: { ...reportedState(), bootId: 'other-boot' },
    });
    fixture.detectChanges();
    expect(panel.saving()).toBe(false);
    expect(panel.dirty()).toBe(false);
    confirmation.next({ id: 'old', epoch: 7, revision: 4 });
    fixture.detectChanges();
    expect(panel.message()).toBeNull();
    expect(panel.base()?.bootId).toBe('other-boot');
  });
});
