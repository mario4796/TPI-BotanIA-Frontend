export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  birthDate: string | null;
  avatarUrl: string | null;
  temperatureUnit: 'celsius' | 'fahrenheit';
  planTier: 'freemium' | 'premium';
  role?: string;
  timeZone: string;
  telegramLinked: boolean;
  telegramUsername?: string | null;
  telegramLinkedAt?: string | null;
  locationName: string | null;
  city: string | null;
  province: string | null;
  provinceGeorefId: string | null;
  localityGeorefId: string | null;
}

export interface UpdateUserProfileRequest {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  email?: string;
  phone?: string | null;
  birthDate?: string | null;
  temperatureUnit?: string;
  locationId?: string | null;
  locationName?: string | null;
}

export interface TelegramLinkResponse {
  code: string;
  botUsername: string;
  deepLink: string;
  expiresAt: string;
}

export interface TelegramTestResponse {
  success: boolean;
  message: string;
}

export interface EmailTestResponse {
  success: boolean;
  message: string;
}

export type NotificationCategoryKey =
  | 'weather'
  | 'plant_risks'
  | 'watering'
  | 'maintenance'
  | 'sensors'
  | 'weekly_summary';

export interface NotificationCategoryPreference {
  category: NotificationCategoryKey;
  pushEnabled: boolean;
  emailEnabled: boolean;
  telegramEnabled: boolean;
}

export interface NotificationPreferences {
  telegramLinked: boolean;
  telegramUsername: string | null;
  telegramEnabled: boolean;
  emailEnabled: boolean;
  quietHoursEnabled: boolean;
  quietFrom: string;
  quietTo: string;
  urgentOverride: boolean;
  categories: NotificationCategoryPreference[];
}

export interface UpdateNotificationPreferencesRequest {
  telegramEnabled: boolean;
  emailEnabled: boolean;
  quietHoursEnabled: boolean;
  quietFrom: string;
  quietTo: string;
  urgentOverride: boolean;
  categories: NotificationCategoryPreference[];
}
