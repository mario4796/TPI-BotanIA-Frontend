import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-profile-photo-button',
  standalone: true,
  templateUrl: './profile-photo-button.html',
  styleUrl: './profile-photo-button.css',
})
export class ProfilePhotoButton {
  readonly label = input('Actualizar foto');
  readonly isUploading = input(false);
  readonly uploadError = input(false);

  readonly photoSelected = output<File>();
  readonly selectionError = signal('');

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const photo = input.files?.[0];
    input.value = '';
    this.selectionError.set('');

    if (!photo) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type)) {
      this.selectionError.set('Elegí una imagen JPG, PNG o WebP.');
      return;
    }
    if (photo.size > 12 * 1024 * 1024) {
      this.selectionError.set('La imagen no puede superar los 12 MB.');
      return;
    }
    this.photoSelected.emit(photo);
  }
}