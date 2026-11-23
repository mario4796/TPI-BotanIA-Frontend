import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AuthStore } from '../../auth/services/auth.store';
import {
  NotificationPreferences,
  UpdateNotificationPreferencesRequest,
  UpdateUserProfileRequest,
  UserProfile,
} from '../models/profile.model';

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly apiUrl = `${environment.apiUrl}/users`;

  getMe(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/me`).pipe(
      tap((profile) => this.syncAuthStore(profile)),
    );
  }

  updateMe(request: UpdateUserProfileRequest): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/me`, request).pipe(
      tap((profile) => this.syncAuthStore(profile)),
    );
  }

  uploadAvatar(photo: File): Observable<UserProfile> {
    const formData = new FormData();
    formData.append('photo', photo);
    return this.http.put<UserProfile>(`${this.apiUrl}/me/avatar`, formData).pipe(
      tap((profile) => this.syncAuthStore(profile)),
    );
  }

  getNotificationPreferences(): Observable<NotificationPreferences> {
    return this.http.get<NotificationPreferences>(`${this.apiUrl}/me/notification-preferences`, {
      withCredentials: true,
    });
  }

  updateNotificationPreferences(
    request: UpdateNotificationPreferencesRequest,
  ): Observable<NotificationPreferences> {
    return this.http.put<NotificationPreferences>(`${this.apiUrl}/me/notification-preferences`, request, {
      withCredentials: true,
    });
  }

  private syncAuthStore(profile: UserProfile): void {
    this.authStore.updateUser({
      id: profile.id,
      email: profile.email,
      displayName: profile.displayName,
      phone: profile.phone,
      birthDate: profile.birthDate,
      avatarUrl: profile.avatarUrl,
      temperatureUnit: profile.temperatureUnit,
      planTier: profile.planTier,
      role: profile.role,
      timeZone: profile.timeZone,
    });
  }
}
