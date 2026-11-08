import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { InterestItem } from '../../models/interest.model';
import { InterestApiService } from '../../services/interest-api.service';

@Component({
  selector: 'app-interest-detail',
  imports: [RouterLink],
  templateUrl: './interest-detail.html',
  styleUrl: './interest-detail.css',
})
export class InterestDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly interestApi = inject(InterestApiService);

  readonly item = signal<InterestItem | null>(null);
  readonly loading = signal(true);
  readonly error = signal(false);

  ngOnInit(): void {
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

  photoUrl(): string | null {
    const storageKey = this.item()?.photoStorageKey;
    return storageKey ? this.interestApi.getPhotoUrl(storageKey) : null;
  }
}
