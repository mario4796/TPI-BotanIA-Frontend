import { computed, inject, Injectable, signal } from '@angular/core';
import { UserLocation } from '../models/location.model';
import { LocationService } from './location.service';

const ACTIVE_LOCATION_KEY = 'botania.active-location';

@Injectable({ providedIn: 'root' })
export class LocationContextStore {
  private readonly service = inject(LocationService);
  private readonly savedLocationId = localStorage.getItem(ACTIVE_LOCATION_KEY);
  private readonly locationsState = signal<UserLocation[]>([]);
  private readonly activeIdState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly locations = this.locationsState.asReadonly();
  readonly activeLocationId = this.activeIdState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly activeLocation = computed(() =>
    this.locationsState().find((location) => location.id === this.activeIdState()) ?? null,
  );

  load(): void {
    if (this.loadingState()) return;
    this.loadingState.set(true);
    this.service.getMine().subscribe({
      next: (locations) => {
        this.locationsState.set(locations);
        const saved = this.activeIdState() ?? this.savedLocationId;
        const selected = locations.find((location) => location.id === saved)
          ?? locations.find((location) => location.isDefault)
          ?? locations[0]
          ?? null;
        this.select(selected?.id ?? null);
        this.loadingState.set(false);
        this.errorState.set(null);
      },
      error: () => {
        this.loadingState.set(false);
        this.errorState.set('No pudimos cargar tus domicilios.');
      },
    });
  }

  select(id: string | null): void {
    this.activeIdState.set(id);
    if (id) localStorage.setItem(ACTIVE_LOCATION_KEY, id);
    else localStorage.removeItem(ACTIVE_LOCATION_KEY);
  }
}
