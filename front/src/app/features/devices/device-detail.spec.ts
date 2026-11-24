import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { UIChart } from '@openng/optimus-ui/chart';
import { PlantCatalogApiService } from '../plants/services/plant-catalog-api.service';
import type { PlantCatalogItem } from '../plants/models/plant.model';
import { DeviceDetail } from './device-detail';
import { fixtureDevice } from './models/device.fixture';
import {
  DeviceDto,
  DeviceUpdate,
  ReadingPage,
  sensorIssues,
  sensorValue,
} from './models/device.model';
import { DeviceApiService } from './services/device-api.service';
import { DeviceStore } from './services/device.store';

describe('device detail sensor alerts and settings', () => {
  const api = {
    assign: vi.fn(() => of(undefined)),
    get: vi.fn(() => of(devices()[0])),
    retire: vi.fn(() => of(undefined)),
    history: vi.fn(() => of({ items: [], nextBeforeId: null } as ReadingPage)),
  };
  const devices = signal<DeviceDto[]>([]);
  const store = {
    devices,
    locations: signal([]),
    detailError: signal(null),
    optionsError: signal(null),
    detailLoading: signal(false),
    realtime: {
      state: signal('connected'),
      updates: new Subject<DeviceUpdate>(),
      synchronized: new Subject<void>(),
    },
    loadDetail: vi.fn(),
    upsert: vi.fn((device: DeviceDto) => devices.set([device])),
    present: (device: DeviceDto) => ({
      ...device,
      plant: null,
      location: 'Patio',
      sensorIssues: sensorIssues(device, Date.now()),
      soilMoisture: sensorValue(device, 'soil_moisture'),
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(UIChart.prototype, 'initChart').mockImplementation(() => {});
    const device = fixtureDevice();
    device.sensors.push(
      { ...device.sensors[0], id: 't', sensorKey: 'temperature', available: false },
      { ...device.sensors[0], id: 'h', sensorKey: 'air_humidity', available: false },
    );
    devices.set([device]);
    const params = convertToParamMap({ id: device.id });
    await TestBed.configureTestingModule({
      imports: [DeviceDetail],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(params), snapshot: { paramMap: params } },
        },
        { provide: DeviceStore, useValue: store },
        { provide: DeviceApiService, useValue: api },
        { provide: PlantCatalogApiService, useValue: { getPlants: () => of([]) } },
      ],
    }).compileComponents();
  });

  it('distinguishes saved assignments from names actually confirmed by the LCD', () => {
    devices.update((rows) =>
      rows.map((d) => ({
        ...d,
        status: 'offline',
        namesSync: {
          pending: true,
          lcdNames: ['Albahaca', 'Planta 2', 'Planta 3', 'Planta 4'],
        },
      })),
    );
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    fixture.componentInstance.tab('settings');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('cuando el equipo vuelva a conectarse');
    expect(fixture.nativeElement.textContent).toContain('Nombre guardado para el LCD: Albahaca');
    devices.update((rows) =>
      rows.map((d) => ({ ...d, status: 'online', namesSync: { ...d.namesSync!, pending: true } })),
    );
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('pendientes de confirmación');
    devices.update((rows) =>
      rows.map((d) => ({ ...d, namesSync: { ...d.namesSync!, pending: false } })),
    );
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Asignación y nombres confirmados por el equipo',
    );
    expect(fixture.nativeElement.textContent).not.toContain('pendientes de confirmación');
  });

  it('offers four positions and loads each saved assignment independently', () => {
    devices.update((rows) =>
      rows.map((d) => ({
        ...d,
        assignments: [{ channel: 2, plantId: 'mint', plantName: 'Menta' }],
      })),
    );
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    fixture.componentInstance.tab('settings');
    fixture.detectChanges();
    const channels = fixture.nativeElement.querySelectorAll('.channel-picker button');
    expect(channels).toHaveLength(4);
    channels[2].click();
    fixture.detectChanges();
    expect(channels[2].getAttribute('aria-pressed')).toBe('true');
    expect(fixture.componentInstance.editPlantId).toBe('mint');
    channels[1].click();
    expect(fixture.componentInstance.editPlantId).toBe('');
  });

  it('allows any sector in the saved domicile when the device has no specific sector', () => {
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    const component = fixture.componentInstance,
      device = devices()[0];
    devices.set([{ ...device, locationAreaId: null }]);
    component.plantChoices.set([
      { id: 'mint', locationId: device.locationId, locationAreaId: 'patio' },
      { id: 'basil', locationId: device.locationId, locationAreaId: 'balcony' },
      { id: 'other', locationId: 'other-home', locationAreaId: null },
    ] as PlantCatalogItem[]);
    expect(component.compatiblePlants().map((p) => p.id)).toEqual(['mint', 'basil']);
    devices.set([{ ...device, locationAreaId: 'patio' }]);
    expect(component.compatiblePlants().map((p) => p.id)).toEqual(['mint']);
  });

  it('sends the selected plant and fourth channel and blocks incompatible choices locally', () => {
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    const component = fixture.componentInstance,
      device = devices()[0];
    component.plantChoices.set([
      { id: 'mint', locationId: device.locationId, locationAreaId: device.locationAreaId },
    ] as PlantCatalogItem[]);
    component.selectChannel(3);
    component.editPlantId = 'mint';
    component.savePlant();
    expect(api.assign).toHaveBeenCalledWith(device.id, 'mint', 3);
    api.assign.mockClear();
    component.editPlantId = 'wrong';
    component.savePlant();
    expect(api.assign).not.toHaveBeenCalled();
    expect(component.actionError()).toContain('domicilio');
  });

  it('blocks a plant already assigned to another position of this same device', () => {
    devices.update((rows) =>
      rows.map((d) => ({
        ...d,
        assignments: [{ channel: 1, plantId: 'mint', plantName: 'Menta' }],
      })),
    );
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.selectChannel(0);
    expect(component.occupiedPlantIds().has('mint')).toBe(true);
    component.selectChannel(1);
    expect(component.occupiedPlantIds().has('mint')).toBe(false);
  });

  it('shows the missing AHT channels while keeping the equipment online and clears on recovery', () => {
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    const alert = fixture.nativeElement.querySelector('.sensor-alert');
    expect(alert.textContent).toContain('Temperatura, Humedad ambiente');
    expect(alert.textContent).toContain('El equipo está conectado');
    devices.update((rows) =>
      rows.map((d) => ({
        ...d,
        sensors: d.sensors.map((sensor) => ({ ...sensor, available: true })),
      })),
    );
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.sensor-alert')).toBeNull();
  });
  it('waits for reported configuration instead of offering obsolete brightness controls', () => {
    devices.set([fixtureDevice({ state: null })]);
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    fixture.componentInstance.activeTab.set('settings');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Esperando el estado del equipo');
    expect(fixture.nativeElement.querySelector('#led-brightness')).toBeNull();
    expect(fixture.nativeElement.querySelector('#led-device')).toBeNull();
  });

  it('groups Wi-Fi and retirement and requires confirmation before deleting', () => {
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    fixture.componentInstance.activeTab.set('settings');
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.equipment-settings');
    expect(card.textContent).toContain('Conexión Wi-Fi');
    expect(card.textContent).toContain('Dar de baja el equipo');
    const range = fixture.nativeElement.querySelector('#led-device');
    expect(range.min).toBe('0');
    expect(fixture.nativeElement.querySelector('#led-brightness')).toBeNull();
    card.querySelector('.retirement-settings button').click();
    fixture.detectChanges();
    expect(fixture.componentInstance.retireOpen()).toBe(true);
    expect(document.body.textContent).toContain('Confirmar baja');
    expect(api.retire).not.toHaveBeenCalled();
    const cancel = Array.from(document.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Cancelar',
    );
    expect(cancel).toBeDefined();
    cancel!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.retireOpen()).toBe(false);
    expect(api.retire).not.toHaveBeenCalled();
  });
  it('refreshes saved history on telemetry and reconnection without manual refresh controls', async () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(DeviceDetail);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      component.tab('history');
      fixture.detectChanges();
      expect(api.history).toHaveBeenCalledTimes(1);
      expect(fixture.nativeElement.textContent).not.toContain('Actualizaciones en vivo activas');
      expect(
        Array.from(fixture.nativeElement.querySelectorAll('button')).some(
          (b) => (b as HTMLButtonElement).textContent?.trim() === 'Actualizar',
        ),
      ).toBe(false);
      store.realtime.updates.next({
        deviceId: 'device-1',
        kind: 'telemetry',
        at: new Date().toISOString(),
        device: null,
      });
      await vi.advanceTimersByTimeAsync(400);
      expect(api.history).toHaveBeenCalledTimes(2);
      store.realtime.synchronized.next();
      await vi.advanceTimersByTimeAsync(400);
      expect(api.history).toHaveBeenCalledTimes(3);
      component.activeTab.set('overview');
      store.realtime.synchronized.next();
      await vi.advanceTimersByTimeAsync(400);
      expect(api.history).toHaveBeenCalledTimes(3);
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
  it('keeps the chart and table visible without a loading message during background refresh', () => {
    const initial = new Subject<ReadingPage>();
    const refresh = new Subject<ReadingPage>();
    api.history.mockReturnValueOnce(initial).mockReturnValueOnce(refresh);
    const fixture = TestBed.createComponent(DeviceDetail);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.tab('history');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cargando mediciones');
    const reading = {
      id: 1,
      sensorId: 'soil',
      sensorKey: 'soil_moisture',
      unit: '%',
      observedAt: new Date(Date.now() - 1000).toISOString(),
      receivedAt: new Date().toISOString(),
      value: 40,
      quality: 'valid' as const,
    };
    initial.next({ items: [reading], nextBeforeId: null });
    initial.complete();
    fixture.detectChanges();
    const table = fixture.nativeElement.querySelector('.readings-table');
    const chart = fixture.nativeElement.querySelector('.history-chart');
    component.loadHistory(false, true);
    fixture.detectChanges();
    expect(component.historyRefreshing()).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('Cargando mediciones');
    expect(fixture.nativeElement.querySelector('.readings-table')).toBe(table);
    expect(fixture.nativeElement.querySelector('.history-chart')).toBe(chart);
    refresh.next({ items: [reading], nextBeforeId: null });
    refresh.complete();
    fixture.detectChanges();
    expect(component.historyRefreshing()).toBe(false);
    expect(component.history()).toHaveLength(1);
    fixture.destroy();
  });
  it('finishes older-page loading before applying a live history refresh', async () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(DeviceDetail);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      const reading = (id: number) => ({
        id,
        sensorId: 'soil',
        sensorKey: 'soil_moisture',
        unit: '%',
        observedAt: new Date(Date.now() - (1000 - id) * 1000).toISOString(),
        receivedAt: new Date().toISOString(),
        value: 40,
        quality: 'valid' as const,
      });
      const older = new Subject<ReadingPage>();
      api.history
        .mockReturnValueOnce(of({ items: [reading(200)], nextBeforeId: 99 }))
        .mockReturnValueOnce(older)
        .mockReturnValueOnce(of({ items: [reading(201)], nextBeforeId: 99 }));
      component.tab('history');
      component.loadHistory(true);
      store.realtime.synchronized.next();
      await vi.advanceTimersByTimeAsync(400);
      expect(api.history).toHaveBeenCalledTimes(2);
      older.next({ items: [reading(99)], nextBeforeId: null });
      older.complete();
      await vi.advanceTimersByTimeAsync(0);
      expect(api.history).toHaveBeenCalledTimes(3);
      expect(
        component
          .history()
          .map((r) => r.id)
          .sort(),
      ).toEqual([200, 201, 99]);
      expect(component.nextBeforeId()).toBeNull();
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
});
