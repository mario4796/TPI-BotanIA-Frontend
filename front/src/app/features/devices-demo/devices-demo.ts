import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DeviceStore } from '../devices/services/device.store';
import { DevicesDemoData } from './devices-demo.data';

@Component({
  selector: 'app-devices-demo',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './devices-demo.html',
  styleUrl: './devices-demo.css',
})
export class DevicesDemo {
  readonly data = inject(DevicesDemoData);
  private readonly release = inject(DeviceStore).acquire();
  ngOnDestroy(): void {
    this.release();
  }
}
