import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { DeviceWatering } from './device-watering';
import { DeviceApiService } from './services/device-api.service';
import { fixtureDevice } from './models/device.fixture';
import { DeviceDto, DeviceSettingsResult } from './models/device.model';
describe('DeviceWatering', () => {
  let ack: Subject<DeviceSettingsResult>;
  let api: {
    configureWatering: ReturnType<typeof vi.fn>;
    wateringCommand: ReturnType<typeof vi.fn>;
  };
  beforeEach(async () => {
    ack = new Subject();
    api = { configureWatering: vi.fn(() => ack), wateringCommand: vi.fn(() => ack) };
    await TestBed.configureTestingModule({
      imports: [DeviceWatering],
      providers: [{ provide: DeviceApiService, useValue: api }],
    }).compileComponents();
  });
  function create() {
    const device = fixtureDevice();
    device.assignments = [{ channel: 0, plantId: 'mint', plantName: 'Menta' }];
    device.state!.settings.enabled = [true, false, false, false];
    device.state!.settings.watering = {
      automatic: false,
      armed: true,
      configured: true,
      pumpPlant: 0,
      soilMin: 30,
      soilMax: 75,
      pulseMs: 2000,
      restMs: 60000,
      tankCalibrated: true,
    };
    device.state!.watering = {
      bootComplete: true,
      hardwareEnabled: true,
      status: 'idle',
      code: 'idle',
      retryAvailable: false,
      retryDurationMs: 0,
      cooldownMs: 0,
    };
    const fixture = TestBed.createComponent(DeviceWatering);
    fixture.componentRef.setInput('device', device);
    fixture.detectChanges();
    return { fixture, panel: fixture.componentInstance, device };
  }
  it('sends the manual command and keeps the reported status idle after acknowledgement', () => {
    const { panel, fixture, device } = create();
    panel.command('start');
    expect(api.wateringCommand).toHaveBeenCalledWith(device.id, 'start', {
      bootId: device.state!.bootId,
      epoch: device.state!.settings.epoch,
      expectedRevision: device.state!.settings.revision,
      durationMs: 2000,
    });
    ack.next({ id: 'command', epoch: 1, revision: 1 });
    fixture.detectChanges();
    expect(device.state!.pump).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Orden aceptada');
    expect(fixture.nativeElement.querySelector('.watering-status').textContent.trim()).toBe(
      'Sin riego activo',
    );
  });
  it('shows a quota rejection without leaving the form busy or resending the command', () => {
    const { panel, fixture, device } = create();
    panel.command('start');
    ack.error(
      new HttpErrorResponse({
        status: 409,
        error: { title: 'Se alcanzó el límite de activación por hora.' },
      }),
    );
    fixture.detectChanges();
    expect(panel.busy()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'límite de activación por hora',
    );
    expect(device.state!.pump).toBe(false);
    expect(api.wateringCommand).toHaveBeenCalledTimes(1);
  });
  it('retries only a reported failed attempt and never sends a new duration', () => {
    const { panel, fixture, device } = create();
    panel.command('retry');
    expect(api.wateringCommand).not.toHaveBeenCalled();
    fixture.componentRef.setInput('device', {
      ...device,
      state: {
        ...device.state!,
        watering: {
          ...device.state!.watering!,
          status: 'interrupted',
          retryAvailable: true,
          retryDurationMs: 1300,
          code: 'tank_low',
        },
      },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('1.3 s pendientes');
    panel.command('retry');
    expect(api.wateringCommand).toHaveBeenCalledWith(device.id, 'retry', {
      bootId: device.state!.bootId,
      epoch: device.state!.settings.epoch,
      expectedRevision: device.state!.settings.revision,
    });
    expect(panel.can('start')).toBe(false);
  });
  it('blocks stale, startup, service, cooldown and unassigned starts', () => {
    const { panel, fixture, device } = create();
    const variants: DeviceDto[] = [
      { ...device, status: 'offline' },
      { ...device, state: { ...device.state!, service: true } },
      {
        ...device,
        state: { ...device.state!, watering: { ...device.state!.watering!, bootComplete: false } },
      },
      {
        ...device,
        state: { ...device.state!, watering: { ...device.state!.watering!, cooldownMs: 1000 } },
      },
      { ...device, assignments: [] },
    ];
    for (const variant of variants) {
      fixture.componentRef.setInput('device', variant);
      fixture.detectChanges();
      panel.command('start');
    }
    expect(api.wateringCommand).not.toHaveBeenCalled();
  });
  it('allows manual watering in automatic mode and accepts a ten-second pause', () => {
    const { panel, fixture, device } = create();
    fixture.componentRef.setInput('device', {
      ...device,
      state: {
        ...device.state!,
        settings: {
          ...device.state!.settings,
          watering: { ...device.state!.settings.watering!, automatic: true, restMs: 10000 },
        },
      },
    });
    fixture.detectChanges();
    expect(panel.can('start')).toBe(true);
    panel.command('start');
    expect(api.wateringCommand).toHaveBeenCalledWith(
      device.id,
      'start',
      expect.objectContaining({ durationMs: 2000 }),
    );
    ack.next({
      id: device.id,
      epoch: device.state!.settings.epoch,
      revision: device.state!.settings.revision,
    });
    panel.draft.restMs = 10000;
    panel.changed();
    panel.save();
    expect(api.configureWatering).toHaveBeenCalledWith(
      device.id,
      expect.objectContaining({ restMs: 10000 }),
    );
  });
  it('preserves edits across remote revisions and refuses to overwrite a conflict', () => {
    const { panel, fixture, device } = create();
    panel.draft.pulseMs = 3000;
    panel.changed();
    fixture.componentRef.setInput('device', {
      ...device,
      state: { ...device.state!, settings: { ...device.state!.settings, revision: 2 } },
    });
    fixture.detectChanges();
    panel.save();
    expect(api.configureWatering).not.toHaveBeenCalled();
    expect(panel.draft.pulseMs).toBe(3000);
  });
  it('waits for the reported configuration before confirming a saved mode', () => {
    const { panel, fixture, device } = create();
    panel.draft.automatic = true;
    panel.changed();
    panel.save();
    expect(api.configureWatering).toHaveBeenCalledWith(
      device.id,
      expect.objectContaining({ automatic: true, armed: true, pumpPlant: 0 }),
    );
    ack.next({ id: 'saved', epoch: 1, revision: 2 });
    fixture.detectChanges();
    expect(panel.pendingRevision()).toBe(2);
    expect(device.state!.settings.watering!.automatic).toBe(false);
    fixture.componentRef.setInput('device', {
      ...device,
      state: {
        ...device.state!,
        settings: {
          ...device.state!.settings,
          revision: 2,
          watering: { ...device.state!.settings.watering!, automatic: true },
        },
      },
    });
    fixture.detectChanges();
    expect(panel.pendingRevision()).toBeNull();
    expect(panel.draft.automatic).toBe(true);
  });
});
