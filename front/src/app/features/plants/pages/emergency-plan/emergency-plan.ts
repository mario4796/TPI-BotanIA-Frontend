import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { MessageModule } from '@openng/optimus-ui/message';
import { PhotoReevaluation } from '../../components/photo-reevaluation/photo-reevaluation';
import { RescueStepCard } from '../../components/rescue-step-card/rescue-step-card';
import { EmergencyPlantData, RescueStep } from '../../models/plant.model';
import { PlantService } from '../../services/plant.service';

@Component({
  selector: 'app-emergency-plan',
  imports: [ButtonModule, MessageModule, RescueStepCard, PhotoReevaluation, RouterLink],
  templateUrl: './emergency-plan.html',
  styleUrl: './emergency-plan.css',
})
export class EmergencyPlan implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly plantService = inject(PlantService);
  private readonly reevaluation = viewChild(PhotoReevaluation);

  readonly alertsOn = signal(false);
  readonly plantId = signal('jazmin-chino');
  readonly plant = signal<EmergencyPlantData | null>(null);
  readonly steps = signal<RescueStep[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.plantId.set(params.get('id') ?? 'jazmin-chino');
      this.loadPlan();
    });
  }

  loadPlan(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.plantService.getEmergencyPlan(this.plantId()).subscribe({
      next: (plan) => {
        if (!plan) {
          this.loadError.set(true);
        } else {
          this.plant.set(plan.plant);
          this.steps.set(plan.steps);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  toggleAlerts(): void {
    this.alertsOn.update((value) => !value);
  }

  scheduleReevaluation(): void {
    this.reevaluation()?.scheduleReminder();
    document.getElementById('reevaluacion')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
