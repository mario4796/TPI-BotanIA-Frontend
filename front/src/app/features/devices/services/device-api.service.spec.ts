import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { DeviceApiService } from './device-api.service';

describe('DeviceApiService', () => {
  let service: DeviceApiService, http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DeviceApiService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('assigns or releases only the selected physical channel with authentication cookies', () => {
    service.assign('device', 'plant', 3).subscribe();
    const pending = http.expectOne(`${environment.apiUrl}/devices/device/plant`);
    expect(pending.request.body).toEqual({ plantId: 'plant', channel: 3 });
    expect(pending.request.withCredentials).toBe(true);
    pending.flush(null);
    service.assign('device', null, 2).subscribe();
    const released = http.expectOne(`${environment.apiUrl}/devices/device/plant`);
    expect(released.request.body).toEqual({ plantId: null, channel: 2 });
    released.flush(null);
  });
  it('sends versioned settings with cookies and preserves the expected revision', () => {
    const request = { bootId: 'boot-1', epoch: 7, expectedRevision: 3, patch: { buzzer: false } };
    service.setSettings('device', request).subscribe();
    const pending = http.expectOne(`${environment.apiUrl}/devices/device/settings`);
    expect(pending.request.method).toBe('PUT');
    expect(pending.request.body).toEqual(request);
    expect(pending.request.withCredentials).toBe(true);
    pending.flush({ id: 'command', epoch: 7, revision: 4 });
  });
  it('registers the literal device ID and placement using cookies', () => {
    const request = {
      externalId: 'esp32-botania-01',
      name: 'Maceta',
      locationId: 'location',
      locationAreaId: null,
      plantId: null,
    };
    service.register(request).subscribe();
    const pending = http.expectOne(`${environment.apiUrl}/devices`);
    expect(pending.request.method).toBe('POST');
    expect(pending.request.body).toEqual(request);
    expect(pending.request.withCredentials).toBe(true);
    expect(pending.request.headers.has('Authorization')).toBe(false);
    pending.flush({});
  });
  it('looks up a QR text without extracting or truncating its ID', () => {
    service.lookup(' esp32-botania-01 ').subscribe();
    const pending = http.expectOne(`${environment.apiUrl}/devices/lookup`);
    expect(pending.request.body).toEqual({ externalId: 'esp32-botania-01' });
    pending.flush({});
  });
  it('keeps history bounds and cursor when loading another page', () => {
    service
      .history('device', 'soil', '2026-10-27T00:00:00Z', '2026-10-28T00:00:00Z', 100)
      .subscribe();
    const pending = http.expectOne(
      (r) => r.url === `${environment.apiUrl}/devices/device/readings`,
    );
    expect(pending.request.params.get('sensorId')).toBe('soil');
    expect(pending.request.params.get('beforeId')).toBe('100');
    expect(pending.request.params.get('to')).toBe('2026-10-28T00:00:00Z');
    expect(pending.request.withCredentials).toBe(true);
    pending.flush({ items: [], nextBeforeId: null });
  });
});
