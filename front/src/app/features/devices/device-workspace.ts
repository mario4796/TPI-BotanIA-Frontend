import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DeviceStore } from './services/device.store';

@Component({
  selector: 'app-device-workspace',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class DeviceWorkspace implements OnInit, OnDestroy {
  private readonly store = inject(DeviceStore);
  private release?: () => void;
  ngOnInit(): void {
    this.release = this.store.acquire();
  }
  ngOnDestroy(): void {
    this.release?.();
  }
}
