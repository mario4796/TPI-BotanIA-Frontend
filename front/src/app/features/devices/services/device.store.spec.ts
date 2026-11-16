import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { AuthStore } from '../../auth/services/auth.store';
import { LocationService } from '../../locations/services/location.service';
import { PlantCatalogApiService } from '../../plants/services/plant-catalog-api.service';
import { DeviceDto, DeviceUpdate } from '../models/device.model';
import { fixtureDevice } from '../models/device.fixture';
import { DeviceApiService } from './device-api.service';
import { DeviceRealtimeService } from './device-realtime.service';
import { DeviceStore } from './device.store';

describe('DeviceStore snapshots and realtime lifecycle', () => {
  let store: DeviceStore, auth: AuthStore, snapshot: Subject<DeviceDto[]>;
  const updates = new Subject<DeviceUpdate>(),
    synchronized = new Subject<void>();
  const realtime = {
    updates,
    synchronized,
    state: signal('connected'),
    start: vi.fn(),
    stop: vi.fn(),
  };
  let release: () => void;
  const user = {
    id: 'user-1',
    email: 'qa@example.test',
    displayName: 'QA',
    planTier: 'freemium' as const,
    timeZone: 'America/Argentina/Buenos_Aires',
  };
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
    snapshot = new Subject<DeviceDto[]>();
    TestBed.configureTestingModule({
      providers: [
        { provide: DeviceApiService, useValue: { list: () => snapshot } },
        { provide: DeviceRealtimeService, useValue: realtime },
        { provide: LocationService, useValue: { getMine: () => of([]) } },
        { provide: PlantCatalogApiService, useValue: { getPlants: () => of([]) } },
      ],
    });
    auth = TestBed.inject(AuthStore);
    auth.setSession(user, false);
    store = TestBed.inject(DeviceStore);
    release = store.acquire();
  });
  afterEach(() => {
    release();
    TestBed.resetTestingModule();
    vi.useRealTimers();
    localStorage.clear();
    sessionStorage.clear();
  });
  it('does not overwrite an event with an older HTTP snapshot', () => {
    updates.next({
      deviceId: 'device-1',
      kind: 'telemetry',
      at: new Date().toISOString(),
      device: fixtureDevice({ name: 'Nuevo' }),
    });
    snapshot.next([fixtureDevice({ name: 'Anterior' })]);
    expect(store.devices()[0].name).toBe('Nuevo');
  });
  it('distinguishes initial loading from background refresh even with no devices', () => {
    expect(store.hasLoaded()).toBe(false);
    snapshot.next([]);
    expect(store.hasLoaded()).toBe(true);
    store.refresh();
    expect(store.loading()).toBe(true);
    expect(store.hasLoaded()).toBe(true);
  });
  it('does not resurrect a retired device when an earlier snapshot finishes', () => {
    store.upsert(fixtureDevice());
    updates.next({
      deviceId: 'device-1',
      kind: 'retired',
      at: new Date().toISOString(),
      device: null,
    });
    snapshot.next([fixtureDevice()]);
    expect(store.devices()).toEqual([]);
  });
  it('clears device data and stops updates when the account changes', () => {
    snapshot.next([fixtureDevice()]);
    auth.setSession({ ...user, id: 'user-2' }, false);
    TestBed.tick();
    expect(store.devices()).toEqual([]);
    expect(realtime.stop).toHaveBeenCalled();
    expect(store.hasLoaded()).toBe(false);
  });
  it('keeps only one live connection while two consumers share the feature', () => {
    const releaseSecond = store.acquire();
    expect(realtime.start).toHaveBeenCalledTimes(1);
    releaseSecond();
    expect(store.loading()).toBe(true);
    release();
    const before = store.devices().length;
    updates.next({
      deviceId: 'device-1',
      kind: 'telemetry',
      at: new Date().toISOString(),
      device: fixtureDevice(),
    });
    expect(store.devices().length).toBe(before);
  });
});
