import { Component, inject } from '@angular/core';
import { UserNoticeService } from './user-notice.service';

@Component({
  selector: 'app-notice',
  templateUrl: './app-notice.html',
  styleUrl: './app-notice.css',
})
export class AppNotice {
  readonly notice = inject(UserNoticeService);
}
