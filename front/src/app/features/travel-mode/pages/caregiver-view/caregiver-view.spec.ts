import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CaregiverArea } from '../../models/travel-mode.models';
import { CaregiverService } from '../../services/caregiver.service';
import { CaregiverView } from './caregiver-view';

describe('CaregiverView', () => {
  let component: CaregiverView;
  let fixture: ComponentFixture<CaregiverView>;
  let caregiverServiceMock: {
    getGarden: ReturnType<typeof vi.fn>;
    recordCare: ReturnType<typeof vi.fn>;
  };

  const mockAreas: CaregiverArea[] = [
    {
      id: 'area-balcon',
      locationId: 'loc-1',
      name: 'Balcón',
      areaType: 'balcony',
      exposure: 'outdoor',
      plants: [
        {
          id: 'plant-tomate',
          name: 'Planta de tomate',
          scientificName: 'Solanum lycopersicum',
          category: 'Huerto',
          image: '/uploads/tomate.jpg',
          nextWatering: 'Hoy',
          moisture: 32.5,
          status: 'healthy',
          lifecycleStage: 'mature',
          tasks: [
            {
              id: 'task-water-1',
              plantId: 'plant-tomate',
              plantName: 'Planta de tomate',
              actionType: 'water',
              title: 'Regar planta de tomate',
              instructions: 'Revisar que el sustrato drene bien.',
              status: 'pending',
              dueAt: '2026-11-22T14:30:00Z',
            },
          ],
        },
      ],
    },
  ];

  beforeEach(async () => {
    caregiverServiceMock = {
      getGarden: vi.fn(),
      recordCare: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CaregiverView],
      providers: [
        { provide: CaregiverService, useValue: caregiverServiceMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: (key: string) => (key === 'token' ? 'token-123' : null) },
              queryParamMap: { get: () => null },
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('loads garden and displays plants on init', () => {
    caregiverServiceMock.getGarden.mockReturnValue(of(mockAreas));

    fixture = TestBed.createComponent(CaregiverView);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(caregiverServiceMock.getGarden).toHaveBeenCalledWith('token-123');
    expect(component.loading()).toBe(false);
    expect(component.totalPlantsCount()).toBe(1);
    expect(component.pendingWaterCount()).toBe(1);
    expect(component.wateredTodayCount()).toBe(0);
    expect(component.filteredPlants()[0].name).toBe('Planta de tomate');
  });

  it('handles 404 error when token is invalid or does not exist', () => {
    const error404 = new HttpErrorResponse({ status: 404, statusText: 'Not Found' });
    caregiverServiceMock.getGarden.mockReturnValue(throwError(() => error404));

    fixture = TestBed.createComponent(CaregiverView);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.errorType()).toBe('not_found');
    expect(component.errorMessage()).toBe('El enlace no es válido o ya no existe.');
  });

  it('handles 400 error when travel mode expired or was revoked', () => {
    const error400 = new HttpErrorResponse({ status: 400, statusText: 'Bad Request' });
    caregiverServiceMock.getGarden.mockReturnValue(throwError(() => error400));

    fixture = TestBed.createComponent(CaregiverView);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.errorType()).toBe('expired_or_revoked');
    expect(component.errorMessage()).toContain('ha finalizado o fue cancelado');
  });

  it('completes a watering task, records care and updates status to watered', () => {
    caregiverServiceMock.getGarden.mockReturnValue(of(mockAreas));
    caregiverServiceMock.recordCare.mockReturnValue(of(undefined));

    fixture = TestBed.createComponent(CaregiverView);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const completeTaskButton = fixture.nativeElement.querySelector(
      '.task-check-btn',
    ) as HTMLButtonElement;
    completeTaskButton.click();

    expect(caregiverServiceMock.recordCare).toHaveBeenCalledWith(
      'token-123',
      'plant-tomate',
      'water',
      expect.objectContaining({ taskId: 'task-water-1' }),
    );

    expect(component.wateredTodayCount()).toBe(1);
    expect(component.pendingWaterCount()).toBe(0);
    expect(component.filteredPlants()[0].isWateredToday).toBe(true);
    expect(component.toastMessage()).toBeTruthy();
  });

  it('submits a caregiver note when completing a watering task', () => {
    caregiverServiceMock.getGarden.mockReturnValue(of(mockAreas));
    caregiverServiceMock.recordCare.mockReturnValue(of(undefined));

    fixture = TestBed.createComponent(CaregiverView);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const plant = component.filteredPlants()[0];
    const waterTask = plant.tasks[0];
    component.openTaskNote(waterTask.id);
    component.setTaskNote(waterTask.id, 'Sustrato muy seco, regué abundante.');
    component.submitTaskNote(plant, waterTask);
    component.toggleTaskCheck(plant, waterTask);

    expect(caregiverServiceMock.recordCare).toHaveBeenCalledWith(
      'token-123',
      'plant-tomate',
      'water',
      expect.objectContaining({
        taskId: 'task-water-1',
        notes: 'Sustrato muy seco, regué abundante.',
      }),
    );
  });
});