import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEVICE_LED_GUIDE } from '../devices/models/device-guide';
@Component({
  selector: 'app-device-help',
  imports: [RouterLink],
  templateUrl: './device-help.html',
  styleUrl: './device-help.css',
})
export class DeviceHelp {
  readonly leds = DEVICE_LED_GUIDE;
}
