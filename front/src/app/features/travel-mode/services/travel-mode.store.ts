import { computed, inject, Injectable, signal } from '@angular/core';
import { TravelModeDto } from '../models/travel-mode.models';
import { TravelModeService } from './travel-mode.service';

@Injectable({ providedIn: 'root' })
export class TravelModeStore {
  private readonly service = inject(TravelModeService);

  private readonly activeModeState = signal<TravelModeDto | null>(null);
  private readonly loadingState = signal(false);
  private readonly actionLoadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly modalOpenState = signal(false);
  private readonly currentLoadedLocationId = signal<string | null>(null);

  readonly activeMode = this.activeModeState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly actionLoading = this.actionLoadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly modalOpen = this.modalOpenState.asReadonly();

  readonly isActive = computed(() => {
    const mode = this.activeModeState();
    if (!mode || !mode.isActive) return false;
    const ends = new Date(mode.endsAt).getTime();
    return ends > Date.now() && !mode.revokedAt;
  });

  readonly remainingDays = computed(() => {
    const mode = this.activeModeState();
    if (!mode) return 0;
    const diff = new Date(mode.endsAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  });

  readonly formattedEndsAt = computed(() => {
    const mode = this.activeModeState();
    if (!mode?.endsAt) return '';
    const date = new Date(mode.endsAt);
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  });

  readonly formattedShortEndsAt = computed(() => {
    const mode = this.activeModeState();
    if (!mode?.endsAt) return '';
    const date = new Date(mode.endsAt);
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
    }).format(date);
  });

  readonly fullShareUrl = computed(() => {
    const mode = this.activeModeState();
    if (!mode) return '';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    // Format friendly clean URL for caregiver: /modo-viaje/{token}
    return `${origin}/modo-viaje/${encodeURIComponent(mode.token)}`;
  });

  load(locationId: string): void {
    if (!locationId) {
      this.clear();
      return;
    }
    this.currentLoadedLocationId.set(locationId);
    this.loadingState.set(true);
    this.errorState.set(null);

    this.service.getActive(locationId).subscribe({
      next: (mode) => {
        if (this.currentLoadedLocationId() === locationId) {
          this.activeModeState.set(mode);
          this.loadingState.set(false);
        }
      },
      error: () => {
        if (this.currentLoadedLocationId() === locationId) {
          this.activeModeState.set(null);
          this.loadingState.set(false);
        }
      },
    });
  }

  start(locationId: string, days: number): Promise<TravelModeDto> {
    this.actionLoadingState.set(true);
    this.errorState.set(null);

    return new Promise((resolve, reject) => {
      this.service.start({ locationId, days }).subscribe({
        next: (dto) => {
          this.activeModeState.set(dto);
          this.actionLoadingState.set(false);
          resolve(dto);
        },
        error: (err: unknown) => {
          this.actionLoadingState.set(false);
          const errorMsg =
            (err as { error?: { detail?: string } })?.error?.detail ||
            'No se pudo activar el Modo Viaje. Verificá si ya tenés uno activo.';
          this.errorState.set(errorMsg);
          reject(err);
        },
      });
    });
  }

  cancel(): Promise<void> {
    const current = this.activeModeState();
    if (!current) return Promise.resolve();

    this.actionLoadingState.set(true);
    this.errorState.set(null);

    return new Promise((resolve, reject) => {
      this.service.cancel(current.id).subscribe({
        next: () => {
          this.activeModeState.set(null);
          this.actionLoadingState.set(false);
          resolve();
        },
        error: (err: unknown) => {
          this.actionLoadingState.set(false);
          const errorMsg =
            (err as { error?: { detail?: string } })?.error?.detail ||
            'No se pudo cancelar el Modo Viaje.';
          this.errorState.set(errorMsg);
          reject(err);
        },
      });
    });
  }

  openModal(): void {
    this.errorState.set(null);
    this.modalOpenState.set(true);
  }

  closeModal(): void {
    this.modalOpenState.set(false);
    this.errorState.set(null);
  }

  clear(): void {
    this.activeModeState.set(null);
    this.currentLoadedLocationId.set(null);
    this.loadingState.set(false);
    this.errorState.set(null);
  }
}
