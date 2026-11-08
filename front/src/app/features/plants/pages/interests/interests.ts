import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InterestItem } from '../../models/interest.model';
import { InterestApiService } from '../../services/interest-api.service';

@Component({
  selector: 'app-interests',
  imports: [RouterLink],
  templateUrl: './interests.html',
  styleUrl: './interests.css',
})
export class Interests implements OnInit {
  private readonly interestApi = inject(InterestApiService);

  readonly interests = signal<InterestItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly deletingId = signal<string | null>(null);

  ngOnInit(): void {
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

  photoUrl(item: InterestItem): string | null {
    return item.photoStorageKey ? this.interestApi.getPhotoUrl(item.photoStorageKey) : null;
  }

  remove(item: InterestItem): void {
    if (this.deletingId() || !window.confirm(`¿Querés quitar ${item.commonName} de tu lista de interés?`)) {
      return;
    }

    this.deletingId.set(item.id);
    this.interestApi.delete(item.id).subscribe({
      next: () => {
        this.interests.update((items) => items.filter((current) => current.id !== item.id));
        this.deletingId.set(null);
      },
      error: () => {
        this.deletingId.set(null);
        this.error.set(true);
      },
    });
  }
}
