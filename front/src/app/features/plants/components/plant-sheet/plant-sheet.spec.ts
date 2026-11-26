import { signal } from '@angular/core';

if (typeof localStorage.getItem !== 'function') {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    },
  });
}
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PlanEntitlementsStore } from '../../../../core/plans/plan-entitlements.store';
import { PremiumActionService } from '../../../../layouts/actions-premium-modal/actions-premium-modal';
import { NotificationStore } from '../../../notifications/services/notification.store';
import { PlantSheetData } from '../../models/plant.model';
import { ActiveOutbreak } from '../../models/outbreak.model';
import { OutbreakApiService } from '../../services/outbreak-api.service';
import { PlantCareApiService } from '../../services/plant-care-api.service';
import {
  PlantDiagnosisApiService,
  PlantPhotoTimelineEntry,
} from '../../services/plant-diagnosis-api.service';
import { PlantSheet } from './plant-sheet';

const photos: PlantPhotoTimelineEntry[] = [
  {
    id: 'older',
    url: '/older.jpg',
    kind: 'profile',
    altText: 'Foto inicial',
    capturedAt: '2026-11-09T23:15:36Z',
    healthStatus: 'healthy',
    healthSummary: 'Estado inicial al registrar la planta.',
  },
  {
    id: 'newer',
    url: '/newer.jpg',
    kind: 'diagnosis',
    altText: 'Seguimiento reciente',
    capturedAt: '2026-11-09T23:28:40Z',
    healthStatus: 'recovering',
    healthSummary:
      'Mejora notable en el color y turgencia de las hojas; persisten daños antiguos visibles.',
  },
];

describe('PlantSheet evaluations entry', () => {
  const plant: PlantSheetData = {
    id: 'plant-1',
    nombre: 'Kalanchoe',
    nombreCientifico: 'Kalanchoe blossfeldiana',
    imagenUrl: '/plant.jpg',
    etiquetas: 'Interior',
    descripcion: 'Una planta de interior.',
    sensor: { conectado: false },
    diagnostico: { estado: 'Saludable', colorTema: 'lime' },
    cuidadosRecomendados: {
      luz: 'Luz natural indirecta',
      humedadSuelo: null,
      temperaturaAmbiente: null,
      humedadAmbiente: null,
    },
    proximaFertilizacion: 'Sin datos',
    recomendaciones: [],
    calendario: [],
  };

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('replaces the photo strip with a summary and a link to every evaluation', async () => {
    await TestBed.configureTestingModule({
      imports: [PlantSheet],
      providers: [
        provideRouter([]),
        {
          provide: PlantDiagnosisApiService,
          useValue: { getPlantPhotoTimeline: () => of(photos) },
        },
        { provide: PlantCareApiService, useValue: {} },
        {
          provide: NotificationStore,
          useValue: {
            notifications: signal([]),
            markAsResolved: vi.fn(),
            loadNotifications: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlantSheet);
    fixture.componentRef.setInput('plantaActual', plant);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    const link = fixture.nativeElement.querySelector('.evaluations-link') as HTMLAnchorElement;

    expect(text).toContain('Última evaluación: Recuperándose');
    expect(text).toContain('2 fotos cargadas');
    expect(text).not.toContain('Mejora notable en el color y turgencia');
    expect(fixture.nativeElement.querySelector('.photo-timeline-list')).toBeNull();
    expect(link.textContent).toContain('Ver todas las evaluaciones');
    expect(link.getAttribute('href')).toBe('/ficha/plant-1/evaluaciones');
  });

  it('shows the compact outbreak banner when the current plant is exposed to an active outbreak', async () => {
    const outbreak: ActiveOutbreak = {
      id: 'outbreak-99',
      conditionCode: 'powdery_mildew',
      conditionName: 'Oídio',
      conditionKind: 'fungal',
      localityName: 'Palermo',
      provinceName: 'CABA',
      affectedUsersCount: 3,
      casesCount: 3,
      primarySpeciesName: 'Tomate',
      weatherContext: null,
      detectedAt: '2026-11-20T12:00:00Z',
      lastCaseAt: '2026-11-21T12:00:00Z',
      expiresAt: '2026-12-05T12:00:00Z',
      preventiveTips: ['Evitá mojar el follaje al regar.'],
      exposedPlants: [{ plantId: 'plant-1', plantName: 'Kalanchoe', exactSpeciesMatch: false }],
    };

    await TestBed.configureTestingModule({
      imports: [PlantSheet],
      providers: [
        provideRouter([]),
        {
          provide: PlantDiagnosisApiService,
          useValue: { getPlantPhotoTimeline: () => of(photos) },
        },
        { provide: PlantCareApiService, useValue: {} },
        {
          provide: OutbreakApiService,
          useValue: { getActiveOutbreaks: () => of([outbreak]) },
        },
        {
          provide: NotificationStore,
          useValue: {
            notifications: signal([]),
            markAsResolved: vi.fn(),
            loadNotifications: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlantSheet);
    fixture.componentRef.setInput('plantaActual', plant);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Posible foco de Oídio en Palermo');
  });

  it('abre el modal Premium al tocar Rehacer Diagnóstico cuando se agota la cuota mensual gratuita', async () => {
    const premiumModal = { open: vi.fn(), close: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PlantSheet],
      providers: [
        provideRouter([]),
        {
          provide: PlantDiagnosisApiService,
          useValue: { getPlantPhotoTimeline: () => of(photos) },
        },
        { provide: PlantCareApiService, useValue: {} },
        {
          provide: NotificationStore,
          useValue: {
            notifications: signal([]),
            markAsResolved: vi.fn(),
            loadNotifications: vi.fn(),
          },
        },
        {
          provide: PlanEntitlementsStore,
          useValue: {
            isPremium: signal(false),
            healthScans: signal({
              isUnlimited: false,
              monthlyUsed: 10,
              monthlyLimit: 20,
              monthlyRemaining: 10,
              plantUsed: 4,
              plantLimit: 4,
              plantRemaining: 0,
              resetsAt: '2026-12-01T03:00:00Z',
            }),
            refresh: vi.fn(),
          },
        },
        { provide: PremiumActionService, useValue: premiumModal },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlantSheet);
    fixture.componentRef.setInput('plantaActual', plant);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.btn-redo-diagnosis') as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Alcanzaste tu límite mensual de escaneos');

    button.click();
    expect(premiumModal.open).toHaveBeenCalledWith({
      action: 'diagnostics',
      currentLabel: 'Diagnósticos usados en esta planta',
      currentValue: '4 de 4',
    });
  });

  it('pide la cámara trasera al rehacer el diagnóstico desde un celular', async () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) =>
      ({
        matches: query === '(pointer: coarse)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }) as unknown as MediaQueryList) as typeof window.matchMedia;

    await TestBed.configureTestingModule({
      imports: [PlantSheet],
      providers: [
        provideRouter([]),
        {
          provide: PlantDiagnosisApiService,
          useValue: { getPlantPhotoTimeline: () => of(photos) },
        },
        { provide: PlantCareApiService, useValue: {} },
        {
          provide: NotificationStore,
          useValue: {
            notifications: signal([]),
            markAsResolved: vi.fn(),
            loadNotifications: vi.fn(),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlantSheet);
    fixture.componentRef.setInput('plantaActual', plant);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('.diagnosis-file-input') as HTMLInputElement;
    const click = vi.spyOn(input, 'click').mockImplementation(() => undefined);
    const button = fixture.nativeElement.querySelector('.btn-redo-diagnosis') as HTMLButtonElement;

    button.click();

    expect(input.getAttribute('capture')).toBe('environment');
    expect(click).toHaveBeenCalled();
    window.matchMedia = originalMatchMedia;
  });
});
