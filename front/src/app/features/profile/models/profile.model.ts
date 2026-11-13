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
