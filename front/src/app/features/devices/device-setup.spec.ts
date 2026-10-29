import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { DeviceSetup } from './device-setup';
import { DeviceStore } from './services/device.store';
import { DeviceApiService } from './services/device-api.service';
import { PlantApiService } from '../plants/services/plant-api.service';
import { LocationContextStore } from '../locations/services/location-context.store';
import { DeviceDto, DeviceLookup, PROTOTYPE_DEVICE_ID } from './models/device.model';
import { fixtureDevice } from './models/device.fixture';

describe('DeviceSetup real onboarding', () => {
  const store = {
    locations: signal([{ id: 'location-1', name: 'Casa', city: 'Buenos Aires', isDefault: true }]),
    optionsError: signal(null),
    loadOptions: vi.fn(),
    upsert: vi.fn(),
  };
  let lookup: Subject<DeviceLookup>, registered: Subject<DeviceDto>;
  const api = { lookup: vi.fn(), register: vi.fn() };
  let component: DeviceSetup;
  let navigate: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.clearAllMocks();
    lookup = new Subject<DeviceLookup>();
    registered = new Subject<DeviceDto>();
    api.lookup.mockReturnValue(lookup);
    api.register.mockReturnValue(registered);
    TestBed.configureTestingModule({
      imports: [DeviceSetup],
      providers: [
        provideRouter([]),
        { provide: DeviceStore, useValue: store },
        { provide: DeviceApiService, useValue: api },
        { provide: PlantApiService, useValue: { getPlants: () => of([]) } },
        { provide: LocationContextStore, useValue: { activeLocationId: signal('location-1') } },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(DeviceSetup);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });
  it('does not invent a successful lookup after a timer', () => {
    component.code = PROTOTYPE_DEVICE_ID;
    component.next();
    expect(component.step()).toBe(1);
    expect(component.checking()).toBe(true);
    lookup.next({ externalId: PROTOTYPE_DEVICE_ID, model: 'ESP32-S3' });
    expect(component.step()).toBe(2);
    expect(component.checking()).toBe(false);
  });
  it('waits for registration and keeps the provisioning state until telemetry arrives', () => {
    component.code = PROTOTYPE_DEVICE_ID;
    component.name = 'Mi maceta';
    component.locationId = 'location-1';
    component.finish();
    expect(navigate).not.toHaveBeenCalled();
    expect(store.upsert).not.toHaveBeenCalled();
    expect(api.register).toHaveBeenCalledWith({
      externalId: PROTOTYPE_DEVICE_ID,
      name: 'Mi maceta',
      locationId: 'location-1',
      locationAreaId: null,
      plantId: null,
    });
    const device = fixtureDevice({ status: 'provisioning', lastSeenAt: null });
    registered.next(device);
    expect(store.upsert).toHaveBeenCalledWith(device);
    expect(navigate).toHaveBeenCalledWith(['/dispositivos', device.id]);
  });
  it('preserves form data when the backend rejects a duplicate ID', () => {
    component.code = PROTOTYPE_DEVICE_ID;
    component.name = 'Mi maceta';
    component.locationId = 'location-1';
    component.finish();
    registered.error(
      new HttpErrorResponse({
        status: 409,
        error: { title: 'Este dispositivo ya está registrado.' },
      }),
    );
    expect(component.error()).toContain('ya está registrado');
    expect(component.name).toBe('Mi maceta');
    expect(component.saving()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
  it.each(['area-1', null])('registers in the selected plant sector (%s)', (locationAreaId) => {
    component.code = PROTOTYPE_DEVICE_ID;
    component.name = 'Mi maceta';
    component.plants.set([{
      id: 'plant-1', name: 'Albahaca', scientificName: 'Ocimum basilicum',
      location: 'Casa', locationId: 'location-1', locationAreaId,
      status: 'Saludable', moisture: null, nextWatering: '', category: 'Aromáticas',
      image: '', alt: 'Albahaca', lifecycleStage: 'mature',
    }]);
    component.plantId = 'plant-1';
    component.finish();
    expect(api.register).toHaveBeenCalledWith({
      externalId: PROTOTYPE_DEVICE_ID, name: 'Mi maceta',
      locationId: 'location-1', locationAreaId, plantId: 'plant-1',
    });
  });
  it('requires an ID and placement before sending data', () => {
    component.next();
    expect(api.lookup).not.toHaveBeenCalled();
    component.name = '';
    component.finish();
    expect(api.register).not.toHaveBeenCalled();
  });
});
