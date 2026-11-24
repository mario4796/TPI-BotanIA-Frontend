import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TravelModeDto } from '../models/travel-mode.models';
import { TravelModeService } from './travel-mode.service';
import { TravelModeStore } from './travel-mode.store';

describe('TravelModeStore', () => {
  let store: TravelModeStore;
  let serviceMock: {
    getActive: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const mockDto: TravelModeDto = {
    id: 'tm-123',
    locationId: 'loc-1',
    token: 'tok-xyz',
    link: '/travel-mode/caregiver?token=tok-xyz',
    shareLink: '/travel-mode/caregiver?token=tok-xyz',
    startedAt: new Date().toISOString(),
    endsAt: futureDate,
    revokedAt: null,
    isActive: true,
  };

  beforeEach(() => {
    serviceMock = {
      getActive: vi.fn(),
      start: vi.fn(),
      cancel: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [TravelModeStore, { provide: TravelModeService, useValue: serviceMock }],
    });

    store = TestBed.inject(TravelModeStore);
  });

  it('initializes with inactive state', () => {
    expect(store.isActive()).toBe(false);
    expect(store.activeMode()).toBeNull();
    expect(store.modalOpen()).toBe(false);
  });

  it('loads active travel mode', () => {
    serviceMock.getActive.mockReturnValue(of(mockDto));

    store.load('loc-1');

    expect(serviceMock.getActive).toHaveBeenCalledWith('loc-1');
    expect(store.activeMode()).toEqual(mockDto);
    expect(store.isActive()).toBe(true);
    expect(store.remainingDays()).toBeGreaterThanOrEqual(6);
    expect(store.fullShareUrl()).toContain('/modo-viaje/tok-xyz');
  });

  it('starts a new travel mode and updates active state', async () => {
    serviceMock.start.mockReturnValue(of(mockDto));

    const result = await store.start('loc-1', 7);

    expect(serviceMock.start).toHaveBeenCalledWith({ locationId: 'loc-1', days: 7 });
    expect(result).toEqual(mockDto);
    expect(store.activeMode()).toEqual(mockDto);
    expect(store.isActive()).toBe(true);
  });

  it('cancels active travel mode', async () => {
    serviceMock.getActive.mockReturnValue(of(mockDto));
    store.load('loc-1');

    serviceMock.cancel.mockReturnValue(of(undefined));
    await store.cancel();

    expect(serviceMock.cancel).toHaveBeenCalledWith('tm-123');
    expect(store.activeMode()).toBeNull();
    expect(store.isActive()).toBe(false);
  });

  it('opens and closes modal', () => {
    store.openModal();
    expect(store.modalOpen()).toBe(true);

    store.closeModal();
    expect(store.modalOpen()).toBe(false);
  });
});
