import { Component, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';

@Component({
  selector: 'app-photo-reevaluation',
  imports: [ButtonModule],
  templateUrl: './photo-reevaluation.html',
  styleUrl: './photo-reevaluation.css',
  host: { id: 'reevaluacion' },
})
export class PhotoReevaluation {
  readonly photoName = signal('');
  readonly photoPreview = signal('');
  readonly reminderOn = signal(false);
  readonly reminderMessage = signal('');

  scheduleReminder(): void {
    this.reminderOn.set(true);
    this.reminderMessage.set('Te vamos a recordar en 48 horas exactas.');
  }

  toggleReminder(): void {
    if (this.reminderOn()) {
      this.reminderOn.set(false);
      this.reminderMessage.set('');
      return;
    }
    this.scheduleReminder();
  }

  onPhotoSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.photoName.set(file.name);
    const reader = new FileReader();
    reader.onload = () => this.photoPreview.set(String(reader.result ?? ''));
    reader.readAsDataURL(file);
  }
}
