import { InjectionToken } from '@angular/core';

export const DEVICE_BASE_PATH = new InjectionToken<string>('DEVICE_BASE_PATH', {
  providedIn: 'root',
  factory: () => '/dispositivos',
});
