import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { InterestApiService } from '../../services/interest-api.service';
import { InterestItem } from '../../models/interest.model';

@Component({
  selector: 'app-interest-detail',
  imports: [RouterLink],
  templateUrl: './interest-detail.html',
  styleUrl: './interest-detail.css',
})
export class InterestDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly interestApi = inject(InterestApiService);

  readonly item = signal<InterestItem | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set(true);
      this.loading.set(false);
      return;
    }

    this.interestApi.getById(id).subscribe({
      next: (item) => {
        this.item.set(item);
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
