import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { DeviceMockStore } from './device-mock.store';

@Component({
  imports: [RouterLink, FormsModule, InputText, SelectButton],
  selector: 'app-device-panel',
  styleUrl: './device-panel.css',
  templateUrl: './device-panel.html',
})
export class DevicePanel {
  private readonly store = inject(DeviceMockStore);
  readonly devices = this.store.devices;
  readonly search = signal('');
  readonly filter = signal<'all' | 'attention' | 'online' | 'offline'>('all');
  readonly filterOptions = [
    { value: 'all', label: 'Todos' },
    { value: 'attention', label: 'Por revisar' },
    { value: 'online', label: 'En línea' },
    { value: 'offline', label: 'Sin conexión' },
  ];
  readonly onlineCount = computed(
    () => this.devices().filter((device) => device.status === 'online').length,
  );
  readonly attentionCount = computed(
    () => this.devices().filter((device) => this.needsAttention(device)).length,
  );
  readonly visibleDevices = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    const filter = this.filter();
    return this.devices()
      .filter((device) => {
        const needsAttention = this.needsAttention(device);
        const matchesFilter =
          filter === 'all' ||
          (filter === 'attention' && needsAttention) ||
          (filter === 'online' && device.status === 'online') ||
          (filter === 'offline' && device.status === 'offline');
        const matchesSearch =
          !query ||
          [device.name, device.plant, device.location, device.id]
            .filter(Boolean)
            .some((value) => value?.toLocaleLowerCase().includes(query));
        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => Number(this.needsAttention(b)) - Number(this.needsAttention(a)));
  });

  needsAttention(device: {
    status: string;
    soilMoisture: number | null;
    automaticThreshold: number;
  }): boolean {
    return (
      device.status === 'offline' ||
      (device.soilMoisture !== null && device.soilMoisture < device.automaticThreshold)
    );
  }
}

export { DevicePanel as PanelDispositivos };
