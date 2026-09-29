import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { StepperModule } from '@openng/optimus-ui/stepper';

type RegisterType = 'plant' | 'seed' | null;
type IdentificationMethod = 'ai' | 'manual' | null;
type Environment = 'indoor' | 'outdoor' | 'covered' | null;

@Component({
  selector: 'app-create-plant',
  imports: [FormsModule, RouterLink, StepperModule],
  templateUrl: './create-plant.html',
  styleUrl: './create-plant.css',
})
export class CreatePlant {
  readonly activeStep = signal(1);
  readonly registerType = signal<RegisterType>(null);
  readonly identificationMethod = signal<IdentificationMethod>(null);
  readonly environment = signal<Environment>(null);
  readonly created = signal(false);

  commonName = '';
  scientificName = '';
  customName = '';
  room = '';
  cultivation = 'Maceta';
  light = 'Luz indirecta';
  date = '';
  quantity = 1;
  notes = '';
  aiPhotoName = '';

  readonly typeLabel = computed(() => (this.registerType() === 'seed' ? 'Semilla' : 'Planta'));
  readonly methodLabel = computed(() =>
    this.registerType() === 'seed'
      ? 'Selección manual'
      : this.identificationMethod() === 'ai'
        ? 'Identificación con IA'
        : 'Carga manual',
  );
  readonly environmentLabel = computed(() => {
    const labels: Record<Exclude<Environment, null>, string> = {
      indoor: 'Interior',
      outdoor: 'Exterior',
      covered: 'Semicubierto',
    };
    return this.environment() ? labels[this.environment()!] : 'Sin seleccionar';
  });

  chooseType(type: Exclude<RegisterType, null>): void {
    this.registerType.set(type);
    this.identificationMethod.set(type === 'seed' ? 'manual' : null);
  }

  startRegistration(type: Exclude<RegisterType, null>): void {
    this.chooseType(type);
    this.goTo(2);
  }

  goTo(step: number): void {
    this.activeStep.set(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.aiPhotoName = input.files?.[0]?.name ?? '';
    if (this.aiPhotoName && !this.commonName) {
      this.commonName = 'Monstera';
      this.scientificName = 'Monstera deliciosa';
    }
  }

  createMockRecord(): void {
    this.created.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  reset(): void {
    this.activeStep.set(1);
    this.registerType.set(null);
    this.identificationMethod.set(null);
    this.environment.set(null);
    this.created.set(false);
    this.commonName = '';
    this.scientificName = '';
    this.customName = '';
    this.room = '';
    this.cultivation = 'Maceta';
    this.light = 'Luz indirecta';
    this.date = '';
    this.quantity = 1;
    this.notes = '';
    this.aiPhotoName = '';
  }
}
