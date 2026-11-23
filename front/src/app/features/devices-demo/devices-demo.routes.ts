import { Routes } from '@angular/router';
import { of } from 'rxjs';
import { DeviceStore } from '../devices/services/device.store';
import { DeviceApiService } from '../devices/services/device-api.service';
import { DeviceRealtimeService } from '../devices/services/device-realtime.service';
import { DEVICE_BASE_PATH } from '../devices/device-navigation';
import { LocationService } from '../locations/services/location.service';
import { LocationContextStore } from '../locations/services/location-context.store';
import { PlantCatalogApiService } from '../plants/services/plant-catalog-api.service';
import { demoLocation, demoPlants, DevicesDemoData } from './devices-demo.data';
import { DevicesDemo } from './devices-demo';

export const devicesDemoRoutes: Routes = [
  {
    path: '',
    component: DevicesDemo,
    providers: [
      DevicesDemoData,
      DeviceStore,
      { provide: DEVICE_BASE_PATH, useValue: '/dispositivos-demo' },
      { provide: DeviceApiService, useExisting: DevicesDemoData },
      { provide: DeviceRealtimeService, useExisting: DevicesDemoData },
      { provide: LocationService, useValue: { getMine: () => of([demoLocation]) } },
      { provide: PlantCatalogApiService, useValue: { getPlants: () => of(demoPlants) } },
      {
        provide: LocationContextStore,
        useValue: {
          activeLocationId: () => demoLocation.id,
          activeLocation: () => demoLocation,
        },
      },
    ],
    children: [
      {
        path: '',
        title: 'BotanIA · Dispositivos · Demo',
        data: { breadcrumb: [{ label: 'Dispositivos · Demo' }] },
        loadComponent: () => import('../devices/device-panel').then((m) => m.DevicePanel),
      },
      {
        path: 'agregar',
        title: 'BotanIA · Agregar dispositivo · Demo',
        data: {
          breadcrumb: [
            { label: 'Dispositivos · Demo', routerLink: '/dispositivos-demo' },
            { label: 'Agregar' },
          ],
        },
        loadComponent: () => import('../devices/device-setup').then((m) => m.DeviceSetup),
      },
      {
        path: ':id',
        title: 'BotanIA · Detalle del dispositivo · Demo',
        data: {
          breadcrumb: [
            { label: 'Dispositivos · Demo', routerLink: '/dispositivos-demo' },
            { label: 'Detalle' },
          ],
        },
        loadComponent: () => import('../devices/device-detail').then((m) => m.DeviceDetail),
      },
    ],
  },
];
