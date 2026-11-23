// Perfil del usuario autenticado (refleja accounts.app_user sin datos sensibles)
export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  phone?: string | null;
  birthDate?: string | null;
  avatarUrl?: string | null;
  temperatureUnit?: 'celsius' | 'fahrenheit';
  planTier: 'freemium' | 'premium';
  role?: string;
  timeZone: string;
}

// Request para /login
export interface LoginRequest {
  email: string;
  password: string;
  rememberMe: boolean;
}

// Request para /register
export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword: string;
  displayName: string;
  phone?: string | null;
  birthDate?: string | null;
  timeZone?: string;
  locationName: string;
  provinceId: string;
  localityId: string;
}

// Respuesta exitosa de autenticación
export interface AuthResponse {
  user: AppUser;
}

// Request para /reset-password
export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
}
