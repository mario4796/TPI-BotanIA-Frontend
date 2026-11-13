import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
  planTier: string;
  createdAt: string;
  disabledAt: string | null;
}

export interface AdminUsersResponse {
  totalUsers: number;
  enabledUsers: number;
  users: AdminUser[];
}

export interface ApiUsageSummary {
  api: string;
  usadas: number;
  limite: number;
  fecha: string;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/admin`;

  getUsers(): Observable<AdminUsersResponse> {
    return this.http.get<AdminUsersResponse>(`${this.apiUrl}/users`);
  }

  getApiUsage(): Observable<ApiUsageSummary[]> {
    return this.http.get<ApiUsageSummary[]>(`${this.apiUrl}/api-usage`);
  }

  setUserEnabled(id: string, enabled: boolean): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/users/${id}/status`, { enabled });
  }
}
