import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { LocationContextStore } from '../locations/services/location-context.store';
import { NurseryReviews, NurserySummary } from './models/nursery.model';
import { Nurseries } from './nurseries';
import { NurseryApiService } from './services/nursery-api.service';

vi.mock('leaflet', () => {
  const map = {
    setView: () => map,
    remove: () => undefined,
    invalidateSize: () => undefined,
    fitBounds: () => undefined,
    panTo: () => undefined,
  };
  return {
    map: () => map,
    control: { zoom: () => ({ addTo: () => undefined }) },
    tileLayer: () => ({ addTo: () => undefined }),
    layerGroup: () => ({ addTo: () => ({}), remove: () => undefined }),
    marker: () => ({
      bindTooltip: () => ({ addTo: () => undefined }),
      on: () => undefined,
      addTo: () => undefined,
      setIcon: () => undefined,
      setZIndexOffset: () => undefined,
    }),
    latLng: () => ({}),
    latLngBounds: () => ({ extend: () => undefined, pad: () => ({}) }),
    divIcon: () => ({}),
    DomEvent: { stop: () => undefined },
  };
});

const nursery: NurserySummary = {
  id: 'nursery-1',
  name: 'Vivero La Raíz',
  address: 'Av. Santa Fe 1234',
  latitude: -34.6,
  longitude: -58.4,
  distanceKm: 1.2,
  hoursLabel: 'Abierto',
  categories: ['Plantas'],
  rating: 4.2,
  reviewCount: 39,
  isNearest: true,
  googleMapsUri: 'https://maps.google.com/?cid=1',
};

const reviews: NurseryReviews = {
  nurseryId: nursery.id,
  name: nursery.name,
  rating: 4.2,
  reviewCount: 39,
  googleMapsUri: 'https://maps.google.com/?cid=39',
  reviews: [
    {
      id: 'good',
      authorName: 'Marina',
      authorUri: 'https://maps.google.com/contrib/marina',
      rating: 5,
      comment: 'Muy buen asesoramiento.',
      createdAt: '2026-10-02T18:30:00Z',
    },
    {
      id: 'bad',
      authorName: 'Luis',
      authorUri: 'https://maps.google.com/contrib/luis',
      rating: 1,
      comment: 'Las plantas llegaron secas.',
      createdAt: '2026-09-01T12:00:00Z',
    },
    {
      id: 'plain',
      authorName: 'Sin perfil',
      authorUri: null,
      rating: 2,
      comment: 'Atención irregular.',
      createdAt: '2026-08-01T12:00:00Z',
    },
  ],
};

describe('Nurseries reviews', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LocationContextStore,
          useValue: {
            load: () => undefined,
            loading: signal(false),
            activeLocationId: signal<string | null>(null),
            error: signal<string | null>(null),
          },
        },
        {
          provide: NurseryApiService,
          useValue: {
            getNearby: () => of({ origin: null, radiusKm: 10, nurseries: [nursery] }),
            getReviews: () => of(reviews),
          },
        },
      ],
    });
  });

  it('atribuye las opiniones a Google y muestra estrellas bajas y altas', async () => {
    const fixture = TestBed.createComponent(Nurseries);
    fixture.detectChanges();
    fixture.componentInstance.nearby.set({
      origin: {
        locationId: 'location-1',
        name: 'Casa',
        city: 'Buenos Aires',
        latitude: -34.6,
        longitude: -58.4,
      },
      radiusKm: 10,
      nurseries: [nursery],
    });
    fixture.componentInstance.select(nursery);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const mapsLink = root.querySelector('.maps-link') as HTMLAnchorElement;
    const authorLinks = [...root.querySelectorAll('.review-author a')] as HTMLAnchorElement[];
    const starRows = [...root.querySelectorAll('.review-stars')];

    expect(root.textContent).toContain('Opiniones de Google');
    expect(root.textContent).toContain('Las plantas llegaron secas.');
    expect(root.textContent).toContain('Muy buen asesoramiento.');
    expect(mapsLink.getAttribute('href')).toBe('https://maps.google.com/?cid=39');
    expect(mapsLink.textContent).toContain('Ver en Google Maps');
    expect(authorLinks.map((link) => link.getAttribute('href'))).toEqual([
      'https://maps.google.com/contrib/marina',
      'https://maps.google.com/contrib/luis',
    ]);
    expect(authorLinks[0].textContent).toContain('Marina');
    expect(root.textContent).toContain('Sin perfil');
    expect(root.querySelectorAll('.review-author a').length).toBe(2);
    expect(starRows.map((row) => row.getAttribute('aria-label'))).toEqual([
      '5 estrellas de 5',
      '1 estrella de 5',
      '2 estrellas de 5',
    ]);
    expect(starRows[1].textContent?.replace(/\s/g, '')).toBe('★☆☆☆☆');
    expect(fixture.componentInstance.externalUrl('javascript:alert(1)')).toBeNull();
  });
});
