// Perfil del usuario autenticado (refleja accounts.app_user sin datos sensibles)[cite: 3]
export interface AppUser {
  id: string; // uuid generado por la BD[cite: 3]
  email: string;
  displayName: string;
  planTier: 'freemium' | 'premium'; // default: 'freemium'[cite: 3]
  timeZone: string; // default: 'America/Argentina/Buenos_Aires'[cite: 3]
}

// Request para /login
export interface LoginRequest {
  email: string;
  password: string; // El backend se encargará de validarlo contra password_hash[cite: 3]
}

// Request para /register
export interface RegisterRequest {
  email: string;
  password: string; 
  displayName: string;
  // timeZone puede ser opcional si el backend inserta el valor por defecto de la BD[cite: 3]
  timeZone?: string; 
}

// Respuesta exitosa de autenticación
export interface AuthResponse {
  // Asumiendo que ASP.NET Core devolverá un JWT (Bearer token) 
  // que Angular guardará (ej. en LocalStorage o Signals) para enviar en cabeceras HTTP.
  token: string; 
  user: AppUser;
}