import { HttpErrorResponse } from '@angular/common/http';
import {
  NgZone,
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as L from 'leaflet';
import { LocationContextStore } from '../locations/services/location-context.store';
import { NearbyNurseries, NurseryReviews, NurserySummary } from './models/nursery.model';
import { NurseryApiService } from './services/nursery-api.service';

const PIN_FLOWER = `<svg class="pin-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="12" cy="5.4" r="3.15"/><circle cx="17.72" cy="8.7" r="3.15"/><circle cx="17.72" cy="15.3" r="3.15"/><circle cx="12" cy="18.6" r="3.15"/><circle cx="6.28" cy="15.3" r="3.15"/><circle cx="6.28" cy="8.7" r="3.15"/><circle cx="12" cy="12" r="2.7"/></g></svg>`;

const PIN_HOME = `<svg class="pin-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M4.2 11.3 12 5 19.8 11.3V19.8H4.2Z"/><g fill="currentColor"><circle cx="12" cy="13.2" r="1.05"/><circle cx="14.05" cy="15.25" r="1.05"/><circle cx="12" cy="17.3" r="1.05"/><circle cx="9.95" cy="15.25" r="1.05"/><circle cx="12" cy="15.25" r="0.85"/></g></svg>`;

@Component({
  selector: 'app-nurseries',
  imports: [],
  styleUrl: './nurseries.css',
  templateUrl: './nurseries.html',
})
export class Nurseries {
  private readonly api = inject(NurseryApiService);
  private readonly locations = inject(LocationContextStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly zone = inject(NgZone);
  private readonly mapHost = viewChild<ElementRef<HTMLDivElement>>('mapHost');

  private map: L.Map | null = null;
  private markerLayer: L.LayerGroup | null = null;
  private readonly markers = new Map<string, L.Marker>();
  private lastRequestedLocationId: string | null = null;
  private reviewRequest = 0;

  readonly nearby = signal<NearbyNurseries | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly canRetry = signal(false);
  readonly selectedId = signal<string | null>(null);
  readonly reviews = signal<NurseryReviews | null>(null);
  readonly reviewsLoading = signal(false);
  readonly reviewsError = signal<string | null>(null);

  readonly origin = computed(() => this.nearby()?.origin ?? null);
  readonly selected = computed(
    () => this.nearby()?.nurseries.find((nursery) => nursery.id === this.selectedId()) ?? null,
  );
  readonly showPanel = computed(() => {
    const nursery = this.selected();
    return nursery !== null && nursery.reviewCount > 0;
  });
  readonly selectedWithoutReviews = computed(() => {
    const nursery = this.selected();
    return nursery !== null && nursery.reviewCount === 0 ? nursery : null;
  });
  readonly mapsLink = computed(() =>
    this.externalUrl(this.reviews()?.googleMapsUri ?? this.selected()?.googleMapsUri),
  );
  readonly empty = computed(() => {
    const data = this.nearby();
    return data !== null && data.nurseries.length === 0 && !this.loading();
  });

  constructor() {
    this.locations.load();
    this.destroyRef.onDestroy(() => {
      this.map?.remove();
      this.map = null;
    });
    effect(() => {
      const loadingLocations = this.locations.loading();
      const locationId = this.locations.activeLocationId();
      const locationError = this.locations.error();
      untracked(() => this.onLocationChange(loadingLocations, locationId, locationError));
    });

    afterNextRender(() => this.mountMap());
  }

  formatKm(value: number): string {
    return `${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 }).format(value)} km`;
  }

  formatRating(value: number): string {
    return new Intl.NumberFormat('es-AR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value);
  }

  reviewLabel(count: number): string {
    return count === 1 ? '1 opinión' : `${count} opiniones`;
  }

  starRow(rating: number): boolean[] {
    const stars = Math.min(5, Math.max(0, Math.round(rating)));
    return [0, 1, 2, 3, 4].map((index) => index < stars);
  }

  starsLabel(rating: number): string {
    const stars = Math.min(5, Math.max(0, Math.round(rating)));
    return stars === 1 ? '1 estrella de 5' : `${stars} estrellas de 5`;
  }

  externalUrl(value: string | null | undefined): string | null {
    if (!value) return null;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
    } catch {
      return null;
    }
  }

  select(nursery: NurserySummary): void {
    this.selectedId.set(nursery.id);
    this.reviews.set(null);
    this.reviewsError.set(null);
    this.reviewRequest++;
    this.refreshIcons();
    this.queueResize(true);

    if (nursery.reviewCount <= 0) {
      this.reviewsLoading.set(false);
      return;
    }

    const request = this.reviewRequest;
    this.reviewsLoading.set(true);
    this.api
      .getReviews(nursery.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (request !== this.reviewRequest) return;
          this.reviews.set(result);
          this.reviewsLoading.set(false);
          this.queueResize(true);
        },
        error: () => {
          if (request !== this.reviewRequest) return;
          this.reviewsLoading.set(false);
          this.reviewsError.set('No pudimos cargar las opiniones.');
          this.queueResize(true);
        },
      });
  }

  close(): void {
    this.reviewRequest++;
    this.selectedId.set(null);
    this.reviews.set(null);
    this.reviewsError.set(null);
    this.reviewsLoading.set(false);
    this.refreshIcons();
    const data = this.nearby();
    if (data) this.fit(data);
    else this.queueResize(false);
  }

  retry(): void {
    const locationId = this.locations.activeLocationId();
    if (!locationId) return;
    this.lastRequestedLocationId = null;
    this.fetchNearby(locationId);
  }

  private onLocationChange(
    loadingLocations: boolean,
    locationId: string | null,
    locationError: string | null,
  ): void {
    if (!locationId) {
      if (loadingLocations) {
        this.loading.set(true);
        this.error.set(null);
        return;
      }
      this.loading.set(false);
      this.nearby.set(null);
      this.close();
      this.clearMarkers();
      this.canRetry.set(false);
      this.error.set(
        locationError ??
          'Elegí o agregá un domicilio en la barra de arriba para ver viveros cerca.',
      );
      this.lastRequestedLocationId = null;
      return;
    }

    if (locationId === this.lastRequestedLocationId) return;
    this.fetchNearby(locationId);
  }

  private fetchNearby(locationId: string): void {
    this.reviewRequest++;
    this.lastRequestedLocationId = locationId;
    this.selectedId.set(null);
    this.reviews.set(null);
    this.reviewsError.set(null);
    this.reviewsLoading.set(false);
    this.loading.set(true);
    this.error.set(null);
    this.canRetry.set(false);

    this.api
      .getNearby(locationId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (this.lastRequestedLocationId !== locationId) return;
          this.nearby.set(data);
          this.loading.set(false);
          this.renderMarkers(data);
        },
        error: (error: HttpErrorResponse) => {
          if (this.lastRequestedLocationId !== locationId) return;
          this.loading.set(false);
          this.nearby.set(null);
          this.clearMarkers();
          this.canRetry.set(error.status !== 422 && error.status !== 404);
          this.error.set(this.messageFor(error));
        },
      });
  }

  private messageFor(error: HttpErrorResponse): string {
    if (error.status === 422) return 'Agregá un domicilio para buscar viveros cerca.';
    if (error.status === 404) return 'No encontramos ese domicilio en tu cuenta.';
    return 'No pudimos cargar los viveros. Reintentá.';
  }

  private mountMap(): void {
    const host = this.mapHost()?.nativeElement;
    if (!host || this.map) return;

    this.zone.runOutsideAngular(() => {
      const map = L.map(host, { zoomControl: false }).setView([-34.6037, -58.3816], 12);

      L.control.zoom({ position: 'topright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      this.map = map;
    });

    const data = this.nearby();
    if (data) this.renderMarkers(data);
    else this.queueResize(false);
  }

  private renderMarkers(data: NearbyNurseries): void {
    const map = this.map;
    if (!map) return;

    this.clearMarkers();
    this.markerLayer = L.layerGroup().addTo(map);

    const origin = L.latLng(data.origin.latitude, data.origin.longitude);
    L.marker(origin, { icon: this.homeIcon(), keyboard: false, interactive: false })
      .bindTooltip(`${data.origin.name}, ${data.origin.city}`, { direction: 'top' })
      .addTo(this.markerLayer);

    for (const nursery of data.nurseries) {
      const marker = L.marker([nursery.latitude, nursery.longitude], {
        icon: this.nurseryIcon(nursery, false),
        title: nursery.name,
        keyboard: true,
        zIndexOffset: nursery.isNearest ? 200 : 0,
      });
      marker.on('click', (event: L.LeafletMouseEvent) => {
        L.DomEvent.stop(event);
        this.zone.run(() => this.select(nursery));
      });
      marker.addTo(this.markerLayer);
      this.markers.set(nursery.id, marker);
    }

    this.fit(data);
  }

  private fit(data: NearbyNurseries): void {
    const map = this.map;
    if (!map) return;
    const bounds = L.latLngBounds([[data.origin.latitude, data.origin.longitude]]);
    for (const nursery of data.nurseries) bounds.extend([nursery.latitude, nursery.longitude]);
    requestAnimationFrame(() => {
      map.invalidateSize();
      if (data.nurseries.length > 0) {
        map.fitBounds(bounds.pad(0.25), { padding: [48, 48], maxZoom: 15, animate: false });
      } else {
        map.setView([data.origin.latitude, data.origin.longitude], 14, { animate: false });
      }
    });
  }

  private refreshIcons(): void {
    const selectedId = this.selectedId();
    for (const nursery of this.nearby()?.nurseries ?? []) {
      const marker = this.markers.get(nursery.id);
      if (!marker) continue;
      const active = nursery.id === selectedId;
      marker.setIcon(this.nurseryIcon(nursery, active));
      marker.setZIndexOffset(active ? 500 : nursery.isNearest ? 200 : 0);
    }
  }

  private queueResize(panToSelected: boolean): void {
    requestAnimationFrame(() => {
      this.map?.invalidateSize();
      requestAnimationFrame(() => {
        this.map?.invalidateSize();
        if (!panToSelected) return;
        const nursery = this.selected();
        if (nursery) this.map?.panTo([nursery.latitude, nursery.longitude]);
      });
    });
  }

  private clearMarkers(): void {
    this.markerLayer?.remove();
    this.markerLayer = null;
    this.markers.clear();
  }

  private homeIcon(): L.DivIcon {
    return L.divIcon({
      className: 'nursery-pin-icon',
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      html: `<div class="home-pin">${PIN_HOME}</div>`,
    });
  }

  private nurseryIcon(nursery: NurserySummary, active: boolean): L.DivIcon {
    const classes = [
      'nursery-pin',
      active ? 'is-active' : '',
      nursery.isNearest ? 'is-nearest' : '',
    ]
      .filter(Boolean)
      .join(' ');
    const size = active ? 46 : 36;
    const half = size / 2;
    return L.divIcon({
      className: 'nursery-pin-icon',
      iconSize: [size, size],
      iconAnchor: [half, half],
      html: `<div class="${classes}"><span class="nursery-pin-label"><strong>${this.escapeHtml(nursery.name)}</strong><small>${this.escapeHtml(this.formatKm(nursery.distanceKm))}</small></span><span class="nursery-pin-dot" aria-hidden="true">${PIN_FLOWER}</span></div>`,
    });
  }

  private escapeHtml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
}

export { Nurseries as ViverosCercanos };
