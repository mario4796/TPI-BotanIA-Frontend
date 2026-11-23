import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  EvaluationFeedbackDto,
  UpsertEvaluationFeedbackRequest,
} from '../models/evaluation-feedback.model';

@Injectable({ providedIn: 'root' })
export class EvaluationFeedbackApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/evaluations`;

  getFeedback(evaluationId: string, plantId?: string | null): Observable<EvaluationFeedbackDto> {
    let params = new HttpParams();
    if (plantId) {
      params = params.set('plantId', plantId);
    }

    return this.http.get<EvaluationFeedbackDto>(
      `${this.baseUrl}/${encodeURIComponent(evaluationId)}/feedback`,
      { params },
    );
  }

  upsertFeedback(
    evaluationId: string,
    request: UpsertEvaluationFeedbackRequest,
  ): Observable<EvaluationFeedbackDto> {
    return this.http.put<EvaluationFeedbackDto>(
      `${this.baseUrl}/${encodeURIComponent(evaluationId)}/feedback`,
      request,
    );
  }

  deleteFeedback(evaluationId: string, plantId?: string | null): Observable<void> {
    let params = new HttpParams();
    if (plantId) {
      params = params.set('plantId', plantId);
    }

    return this.http.delete<void>(
      `${this.baseUrl}/${encodeURIComponent(evaluationId)}/feedback`,
      { params },
    );
  }
}
