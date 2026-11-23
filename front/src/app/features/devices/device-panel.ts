import { DEVICE_BASE_PATH } from './device-navigation';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { DeviceStore } from './services/device.store';
import { SOIL_DRY_THRESHOLD, statusLabel } from './models/device.model';
import { LocationContextStore } from '../locations/services/location-context.store';

@Component({
  imports: [RouterLink, FormsModule, DatePipe, InputText, SelectButton],
  selector: 'app-device-panel',
  styleUrl: './device-panel.css',
  templateUrl: './device-panel.html',
})
export class DevicePanel {
  readonly basePath = inject(DEVICE_BASE_PATH);
  readonly store = inject(DeviceStore);
  readonly locationContext = inject(LocationContextStore);
  readonly devices = computed(() =>
    this.store
      .views()
      .filter((device) => device.locationId === this.locationContext.activeLocationId()),
  );
  readonly statusLabel = statusLabel;
  readonly search = signal('');
  readonly filter = signal<'all' | 'attention' | 'online' | 'offline'>('all');
  readonly filterOptions = [
    { value: 'all', label: 'Todos' },
    { value: 'attention', label: 'Por revisar' },
    { value: 'online', label: 'En línea' },
    { value: 'offline', label: 'Sin conexión' },
  ];
  readonly onlineCount = computed(() => this.devices().filter((d) => d.status === 'online').length);
  readonly attentionCount = computed(
    () => this.devices().filter((d) => this.needsAttention(d)).length,
  );
  readonly visibleDevices = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.devices()
      .filter((d) => {
        const filter = this.filter();
        return (
          (filter === 'all' ||
            (filter === 'attention' && this.needsAttention(d)) ||
            d.status === filter) &&
          (!query ||
            [d.name, d.plant, d.location, d.externalId].some((s) =>
              s?.toLocaleLowerCase().includes(query),
            ))
        );
      })
      .sort((a, b) => Number(this.needsAttention(b)) - Number(this.needsAttention(a)));
  });
  needsAttention(device: {
    status: string;
    soilMoisture: number | null;
    sensorIssues?: string[];
  }): boolean {
    return (
      device.status === 'offline' ||
      device.status === 'fault' ||
      !!device.sensorIssues?.length ||
      (device.soilMoisture !== null && device.soilMoisture < SOIL_DRY_THRESHOLD)
    );
  }
}
export { DevicePanel as PanelDispositivos };
