import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { DevicePanel } from './device-panel';
import { DeviceStore } from './services/device.store';
import { LocationContextStore } from '../locations/services/location-context.store';
import { fixtureDevice } from './models/device.fixture';

describe('DevicePanel location selection', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('scopes counters and filters without removing devices from the shared store', () => {
    const activeLocationId = signal<string | null>('home');
    const views = signal([
      {
        ...fixtureDevice({ id: 'a', locationId: 'home', status: 'online' }),
        plant: 'Rosa',
        location: 'Casa',
        sensorIssues: [],
        soilMoisture: 50,
      },
      {
        ...fixtureDevice({ id: 'b', locationId: 'flat', status: 'offline' }),
        plant: 'Poto',
        location: 'Departamento',
        sensorIssues: [],
        soilMoisture: null,
      },
    ]);
    TestBed.configureTestingModule({
      providers: [
        { provide: DeviceStore, useValue: { views } },
        { provide: LocationContextStore, useValue: { activeLocationId } },
      ],
    });
    const panel = TestBed.runInInjectionContext(() => new DevicePanel());
    expect(panel.devices().map((d) => d.id)).toEqual(['a']);
    expect(panel.onlineCount()).toBe(1);
    expect(panel.attentionCount()).toBe(0);
    activeLocationId.set('flat');
    expect(panel.visibleDevices().map((d) => d.id)).toEqual(['b']);
    expect(panel.onlineCount()).toBe(0);
    expect(panel.attentionCount()).toBe(1);
    panel.search.set('Rosa');
    expect(panel.visibleDevices()).toEqual([]);
    expect(views().length).toBe(2);
    activeLocationId.set(null);
    expect(panel.devices()).toEqual([]);
  });
});
