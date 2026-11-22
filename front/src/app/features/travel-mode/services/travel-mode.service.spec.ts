import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { environment } from '../../../../environments/environment';
import { TravelModeDto, StartTravelModeRequest } from '../models/travel-mode.models';
import { TravelModeService } from './travel-mode.service';

describe('TravelModeService', () => {
  let service: TravelModeService;
  let httpMock: HttpTestingController;

  const mockTravelMode: TravelModeDto = {
    id: 'travel-mode-1',
    locationId: 'loc-1',
    token: 'token-abc-123',
    link: '/travel-mode/caregiver?token=token-abc-123',
    shareLink: '/travel-mode/caregiver?token=token-abc-123',
    startedAt: '2026-11-22T00:00:00Z',
    endsAt: '2026-11-29T00:00:00Z',
    revokedAt: null,
    isActive: true,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), TravelModeService],
    });
    service = TestBed.inject(TravelModeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('starts travel mode with POST and withCredentials', () => {
    const request: StartTravelModeRequest = {
      locationId: 'loc-1',
      days: 7,
    };

    let result: TravelModeDto | undefined;
    service.start(request).subscribe((res) => (result = res));

    const req = httpMock.expectOne(`${environment.apiUrl}/travel-mode`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    expect(req.request.withCredentials).toBe(true);

    req.flush(mockTravelMode);
    expect(result).toEqual(mockTravelMode);
  });

  it('gets active travel mode for location with GET and withCredentials', () => {
    let result: TravelModeDto | null | undefined;
    service.getActive('loc-1').subscribe((res) => (result = res));

    const req = httpMock.expectOne(`${environment.apiUrl}/travel-mode/active?locationId=loc-1`);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBe(true);

    req.flush(mockTravelMode);
    expect(result).toEqual(mockTravelMode);
  });

  it('returns null when getActive returns 404', () => {
    let result: TravelModeDto | null | undefined;
    service.getActive('loc-empty').subscribe((res) => (result = res));

    const req = httpMock.expectOne(`${environment.apiUrl}/travel-mode/active?locationId=loc-empty`);
    req.flush({ detail: 'No active travel mode' }, { status: 404, statusText: 'Not Found' });

    expect(result).toBeNull();
  });

  it('cancels travel mode with POST to /{id}/cancel and withCredentials', () => {
    let completed = false;
    service.cancel('travel-mode-1').subscribe(() => (completed = true));

    const req = httpMock.expectOne(`${environment.apiUrl}/travel-mode/travel-mode-1/cancel`);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);

    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(completed).toBe(true);
  });
});
