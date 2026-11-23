export type EvaluationUsefulness = 'useful' | 'partial' | 'not_useful' | 'unsure';
export type EvaluationActionTaken = 'all' | 'some' | 'none' | 'not_yet';

export interface EvaluationFeedbackDto {
  id: string;
  evaluationId: string;
  locationId: string;
  plantId: string | null;
  usefulness: EvaluationUsefulness | null;
  actionTaken: EvaluationActionTaken | null;
  observation: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertEvaluationFeedbackRequest {
  plantId?: string | null;
  usefulness: EvaluationUsefulness | null;
  actionTaken: EvaluationActionTaken | null;
  observation: string | null;
}

export interface EvaluationContextUsedDto {
  invokedAi: boolean;
  contextVersion: string;
  promptVersion: string;
  windowDays: number;
  careEventsCount: number;
  previousAssessmentsCount: number;
  feedbacksCount: number;
  observationsCount: number;
  gardenGeneralFeedbacksCount: number;
  includedSensor: boolean;
  includedWeather: boolean;
  careEventIds: string[];
  assessmentIds: string[];
  feedbackIds: string[];
  observationIds: string[];
  omittedItems: string[];
}
