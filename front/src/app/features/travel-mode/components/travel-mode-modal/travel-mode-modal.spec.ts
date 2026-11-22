import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocationContextStore } from '../../../locations/services/location-context.store';
import { TravelModeStore } from '../../services/travel-mode.store';
import { TravelModeModal } from './travel-mode-modal';

describe('TravelModeModal', () => {
  let component: TravelModeModal;
  let fixture: ComponentFixture<TravelModeModal>;
  let storeMock: {
    modalOpen: ReturnType<typeof vi.fn>;
    isActive: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    actionLoading: ReturnType<typeof vi.fn>;
    formattedEndsAt: ReturnType<typeof vi.fn>;
    remainingDays: ReturnType<typeof vi.fn>;
    fullShareUrl: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
    closeModal: ReturnType<typeof vi.fn>;
  };

  let locationStoreMock: {
    activeLocationId: ReturnType<typeof vi.fn>;
    activeLocation: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    storeMock = {
      modalOpen: vi.fn().mockReturnValue(true),
      isActive: vi.fn().mockReturnValue(false),
      error: vi.fn().mockReturnValue(null),
      actionLoading: vi.fn().mockReturnValue(false),
      formattedEndsAt: vi.fn().mockReturnValue('29/11/2026, 14:00'),
      remainingDays: vi.fn().mockReturnValue(7),
      fullShareUrl: vi.fn().mockReturnValue('http://localhost:4200/modo-viaje/tok-123'),
      start: vi.fn().mockResolvedValue({}),
      cancel: vi.fn().mockResolvedValue(undefined),
      closeModal: vi.fn(),
    };

    locationStoreMock = {
      activeLocationId: vi.fn().mockReturnValue('loc-123'),
      activeLocation: vi.fn().mockReturnValue({ id: 'loc-123', name: 'Mi Casa' }),
    };

    await TestBed.configureTestingModule({
      imports: [TravelModeModal],
      providers: [
        { provide: TravelModeStore, useValue: storeMock },
        { provide: LocationContextStore, useValue: locationStoreMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TravelModeModal);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('selects day presets correctly', () => {
    component.setPreset(14);
    expect(component.selectedPresetDays()).toBe(14);
    expect(component.effectiveDays()).toBe(14);

    component.setPreset('custom');
    component.customDays.set(20);
    expect(component.effectiveDays()).toBe(20);
  });

  it('calls store.start when startTravelMode is triggered', async () => {
    component.setPreset(7);
    await component.startTravelMode();

    expect(storeMock.start).toHaveBeenCalledWith('loc-123', 7);
  });

  it('closes modal', () => {
    component.close();
    expect(storeMock.closeModal).toHaveBeenCalled();
  });
});
