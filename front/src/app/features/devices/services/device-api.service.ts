import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import {
  DeviceDto,
  DeviceLookup,
  ReadingPage,
  RegisterDeviceRequest,
  UpdateDeviceRequest,
  DeviceSettingsRequest,
  DeviceSettingsResult,
  DeviceWateringRequest,
  DeviceWateringCommand,
} from '../models/device.model';

@Injectable({ providedIn: 'root' })
export class DeviceApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/devices`;
  list(offset = 0) {
    return this.http.get<DeviceDto[]>(this.url, {
      params: { offset, limit: 100 },
      withCredentials: true,
    });
  }
  get(id: string) {
    return this.http.get<DeviceDto>(`${this.url}/${encodeURIComponent(id)}`, {
      withCredentials: true,
    });
  }
  lookup(externalId: string) {
    return this.http.post<DeviceLookup>(
      `${this.url}/lookup`,
      { externalId: externalId.trim() },
      { withCredentials: true },
    );
  }
  register(request: RegisterDeviceRequest) {
    return this.http.post<DeviceDto>(this.url, request, { withCredentials: true });
  }
  update(id: string, request: UpdateDeviceRequest) {
    return this.http.put<void>(`${this.url}/${encodeURIComponent(id)}`, request, {
      withCredentials: true,
    });
  }
  setSettings(id: string, request: DeviceSettingsRequest) {
    return this.http.put<DeviceSettingsResult>(
      `${this.url}/${encodeURIComponent(id)}/settings`,
      request,
      {
        withCredentials: true,
      },
    );
  }
  assign(id: string, plantId: string | null, channel = 0) {
    return this.http.put<void>(
      `${this.url}/${encodeURIComponent(id)}/plant`,
      { plantId, channel },
      { withCredentials: true },
    );
  }
  configureWatering(id: string, request: DeviceWateringRequest) {
    return this.http.put<DeviceSettingsResult>(
      `${this.url}/${encodeURIComponent(id)}/watering`,
      request,
      { withCredentials: true },
    );
  }
  wateringCommand(id: string, action: 'start' | 'stop' | 'retry', request: DeviceWateringCommand) {
    return this.http.post<DeviceSettingsResult>(
      `${this.url}/${encodeURIComponent(id)}/watering/${action}`,
      request,
      { withCredentials: true },
    );
  }
  retire(id: string) {
    return this.http.delete<void>(`${this.url}/${encodeURIComponent(id)}`, {
      withCredentials: true,
    });
  }
  history(id: string, sensorId: string, from: string, to: string, beforeId?: number | null) {
    let params = new HttpParams()
      .set('sensorId', sensorId)
      .set('from', from)
      .set('to', to)
      .set('limit', 200);
    if (beforeId != null) params = params.set('beforeId', beforeId);
    return this.http.get<ReadingPage>(`${this.url}/${encodeURIComponent(id)}/readings`, {
      params,
      withCredentials: true,
    });
  }
}

export function deviceError(
  error: unknown,
  fallback = 'No pudimos completar la operación. Intentá nuevamente.',
): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0)
      return 'No pudimos comunicarnos con BotanIA. Revisá tu conexión e intentá nuevamente.';
    if (error.status === 401) return 'Tu sesión venció. Volvé a iniciar sesión.';
    if (error.status === 429)
      return 'Hubo varios intentos seguidos. Esperá un minuto y volvé a probar.';
    if (error.status >= 500)
      return 'El servicio no está disponible en este momento. Intentá nuevamente.';
    if (typeof error.error?.detail === 'string') return error.error.detail;
    if (typeof error.error?.title === 'string') return error.error.title;
  }
  return fallback;
}
