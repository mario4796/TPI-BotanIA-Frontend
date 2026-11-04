import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { HttpError, HubConnection } from '@microsoft/signalr';
import { vi } from 'vitest';
import { AuthStore } from '../../auth/services/auth.store';
import { DEVICE_HUB_FACTORY, DeviceRealtimeService, deviceHubUrl } from './device-realtime.service';
import { fixtureDevice } from '../models/device.fixture';

const hub = {
  start: vi.fn(),
  stop: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
  onclose: vi.fn(),
  onreconnecting: vi.fn(),
  onreconnected: vi.fn(),
  url: vi.fn(),
  builds: vi.fn(),
};

describe('DeviceRealtimeService', () => {
  let service: DeviceRealtimeService, auth: AuthStore;
  const navigate = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    hub.start.mockReset().mockResolvedValue(undefined);
    hub.stop.mockReset().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate, url: '/dispositivos' } },
        {
          provide: DEVICE_HUB_FACTORY,
          useValue: () => {
            hub.builds();
            return hub as unknown as HubConnection;
          },
        },
      ],
    });
    auth = TestBed.inject(AuthStore);
    auth.setSession(
      {
        id: 'user',
        email: 'qa@test.invalid',
        displayName: 'QA',
        planTier: 'freemium',
        timeZone: 'America/Argentina/Buenos_Aires',
      },
      false,
    );
    service = TestBed.inject(DeviceRealtimeService);
  });
  afterEach(() => {
    service.stop();
    TestBed.resetTestingModule();
    vi.useRealTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  it('derives the hub path for development and production', () => {
    expect(deviceHubUrl('https://localhost:7031/api')).toBe('https://localhost:7031/hubs/devices');
    expect(deviceHubUrl('/api')).toBe('/hubs/devices');
  });
  it('prevents duplicate connections', async () => {
    service.start();
    service.start();
    await Promise.resolve();
    expect(hub.builds).toHaveBeenCalledTimes(1);
    expect(service.state()).toBe('connected');
  });
  it('drops callbacks from a stopped connection', async () => {
    const received = vi.fn();
    service.updates.subscribe(received);
    service.start();
    await Promise.resolve();
    const callback = hub.on.mock.calls[0][1];
    service.stop();
    callback({
      deviceId: 'device-1',
      kind: 'telemetry',
      at: new Date().toISOString(),
      device: fixtureDevice(),
    });
    expect(received).not.toHaveBeenCalled();
    expect(hub.off).toHaveBeenCalledWith('deviceUpdated');
  });
  it('asks for an HTTP synchronization after reconnecting', async () => {
    service.start();
    await Promise.resolve();
    const synchronize = vi.fn();
    service.synchronized.subscribe(synchronize);
    hub.onreconnected.mock.calls[0][0]();
    expect(synchronize).toHaveBeenCalledTimes(1);
  });
  it('clears the local profile on a 401 without exposing a token', async () => {
    hub.start.mockRejectedValueOnce(new HttpError('Unauthorized', 401));
    service.start();
    await Promise.resolve();
    await Promise.resolve();
    expect(auth.currentUser()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/dispositivos' },
    });
  });
});
