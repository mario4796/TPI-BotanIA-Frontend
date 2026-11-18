import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { NotificationStore } from '../../../notifications/services/notification.store';
import { PlantSheetData } from '../../models/plant.model';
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
});
