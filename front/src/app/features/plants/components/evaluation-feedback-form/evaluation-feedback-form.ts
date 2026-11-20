import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  EvaluationActionTaken,
  EvaluationFeedbackDto,
  EvaluationUsefulness,
} from '../../models/evaluation-feedback.model';
import { EvaluationFeedbackApiService } from '../../services/evaluation-feedback-api.service';

@Component({
  selector: 'app-evaluation-feedback-form',
  imports: [FormsModule],
  templateUrl: './evaluation-feedback-form.html',
  styleUrl: './evaluation-feedback-form.css',
})
export class EvaluationFeedbackForm {
  private readonly feedbackApi = inject(EvaluationFeedbackApiService);

  readonly evaluationId = input.required<string>();
  readonly plantId = input<string | null>(null);
  readonly initialFeedback = input<EvaluationFeedbackDto | null>(null);
  readonly heading = input('¿Te sirvió este consejo?');

  readonly feedbackSaved = output<EvaluationFeedbackDto>();
  readonly feedbackDeleted = output<void>();

  readonly usefulnessOptions: { value: EvaluationUsefulness; label: string; icon: string }[] = [
    { value: 'useful', label: 'Me sirvió', icon: 'thumb_up' },
    { value: 'partial', label: 'En parte', icon: 'thumbs_up_down' },
    { value: 'not_useful', label: 'No me sirvió', icon: 'thumb_down' },
    { value: 'unsure', label: 'Todavía no sé', icon: 'schedule' },
  ];

  readonly actionOptions: { value: EvaluationActionTaken; label: string }[] = [
    { value: 'all', label: 'Seguí las recomendaciones' },
    { value: 'some', label: 'Seguí algunas' },
    { value: 'none', label: 'No las seguí' },
    { value: 'not_yet', label: 'Todavía no' },
  ];

  readonly savedFeedback = signal<EvaluationFeedbackDto | null>(null);
  readonly usefulness = signal<EvaluationUsefulness | null>(null);
  readonly actionTaken = signal<EvaluationActionTaken | null>(null);
  readonly observation = signal('');
  readonly expanded = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly savedMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly hasDraftContent = computed(
    () =>
      this.usefulness() !== null ||
      this.actionTaken() !== null ||
      this.observation().trim().length > 0,
  );

  readonly savedSummaryParts = computed(() => {
    const saved = this.savedFeedback();
    if (!saved) {
      return [];
    }

    const parts: string[] = [];
    if (saved.usefulness) {
      const label = this.usefulnessOptions.find((o) => o.value === saved.usefulness)?.label;
      if (label) parts.push(label);
    }
    if (saved.actionTaken) {
      const label = this.actionOptions.find((o) => o.value === saved.actionTaken)?.label;
      if (label) parts.push(label);
    }
    if (saved.observation?.trim()) {
      const text = saved.observation.trim();
      parts.push(`“${text.length > 72 ? `${text.slice(0, 69)}...` : text}”`);
    }
    return parts;
  });

  constructor() {
    effect(() => {
      const initial = this.initialFeedback();
      this.savedFeedback.set(initial);
      this.syncDraftFromFeedback(initial);
      this.expanded.set(false);
      this.errorMessage.set(null);
      this.savedMessage.set(null);
    });
  }

  toggleUsefulness(option: EvaluationUsefulness): void {
    this.savedMessage.set(null);
    this.errorMessage.set(null);
    const next = this.usefulness() === option ? null : option;
    this.usefulness.set(next);
    if (next !== null) {
      this.expanded.set(true);
    }
  }

  toggleAction(option: EvaluationActionTaken): void {
    this.savedMessage.set(null);
    this.errorMessage.set(null);
    this.actionTaken.update((current) => (current === option ? null : option));
  }

  onObservationChange(value: string): void {
    this.savedMessage.set(null);
    this.errorMessage.set(null);
    this.observation.set(value);
  }

  openEditor(): void {
    this.savedMessage.set(null);
    this.errorMessage.set(null);
    this.expanded.set(true);
  }

  cancelEditor(): void {
    this.errorMessage.set(null);
    this.savedMessage.set(null);
    this.syncDraftFromFeedback(this.savedFeedback());
    this.expanded.set(false);
  }

  save(): void {
    if (!this.hasDraftContent() || this.saving() || this.deleting()) {
      return;
    }

    const trimmedObservation = this.observation().trim();
    this.saving.set(true);
    this.errorMessage.set(null);
    this.savedMessage.set(null);

    this.feedbackApi
      .upsertFeedback(this.evaluationId(), {
        plantId: this.plantId(),
        usefulness: this.usefulness(),
        actionTaken: this.actionTaken(),
        observation: trimmedObservation ? trimmedObservation : null,
      })
      .subscribe({
        next: (saved) => {
          this.savedFeedback.set(saved);
          this.syncDraftFromFeedback(saved);
          this.saving.set(false);
          this.expanded.set(false);
          this.savedMessage.set('Guardado · Se tendrá en cuenta en la próxima evaluación.');
          this.feedbackSaved.emit(saved);
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set('No pudimos guardar tu valoración. Verificá tu conexión e intentá de nuevo.');
        },
      });
  }

  remove(): void {
    if (!this.savedFeedback() || this.saving() || this.deleting()) {
      return;
    }

    this.deleting.set(true);
    this.errorMessage.set(null);
    this.savedMessage.set(null);

    this.feedbackApi.deleteFeedback(this.evaluationId(), this.plantId()).subscribe({
      next: () => {
        this.savedFeedback.set(null);
        this.syncDraftFromFeedback(null);
        this.deleting.set(false);
        this.expanded.set(false);
        this.savedMessage.set('Valoración quitada de futuras evaluaciones.');
        this.feedbackDeleted.emit();
      },
      error: () => {
        this.deleting.set(false);
        this.errorMessage.set('No pudimos quitar la valoración. Intentá nuevamente.');
      },
    });
  }

  private syncDraftFromFeedback(feedback: EvaluationFeedbackDto | null): void {
    this.usefulness.set(feedback?.usefulness ?? null);
    this.actionTaken.set(feedback?.actionTaken ?? null);
    this.observation.set(feedback?.observation ?? '');
  }
}
