import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InterestApiService } from '../../services/interest-api.service';
import { InterestItem } from '../../models/interest.model';

@Component({
  selector: 'app-interests',
  imports: [RouterLink],
  templateUrl: './interests.html',
  styleUrl: './interests.css',
})
export class Interests {
  private readonly interestApi = inject(InterestApiService);

  readonly interests = signal<InterestItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.interestApi.getAll().subscribe({
      next: (items) => {
        this.interests.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  photoUrl(item: InterestItem): string {
    return item.photoStorageKey
      ? this.interestApi.getPhotoUrl(item.photoStorageKey)
      : '/plants/jazmin.png';
  }
}
