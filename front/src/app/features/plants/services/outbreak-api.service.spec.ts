import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { OutbreakApiService } from './outbreak-api.service';

describe('OutbreakApiService', () => {
  let service: OutbreakApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OutbreakApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests active outbreaks with locationId query param when provided', () => {
    let receivedCount = -1;
    service.getActiveOutbreaks('loc-123').subscribe((items) => (receivedCount = items.length));

    const req = httpMock.expectOne(`${environment.apiUrl}/outbreaks/active?locationId=loc-123`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
    expect(receivedCount).toBe(0);
  });

  it('requests active outbreaks without query params when locationId is null', () => {
    service.getActiveOutbreaks(null).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/outbreaks/active`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });
});
