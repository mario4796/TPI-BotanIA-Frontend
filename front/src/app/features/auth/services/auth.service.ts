import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { AuthResponse, LoginRequest, RegisterRequest } from '../models/auth.model';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);

  // Apuntamos al esquema "accounts" que definiste en la base de datos[cite: 3]
  private readonly apiUrl = `${environment.apiUrl}/accounts`;

  /**
   * Inicia sesión con credenciales existentes.
   * Utilizado en la ruta: /login[cite: 2]
   */
  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials);
  }

  /**
   * Registra un nuevo usuario en la plataforma.
   * Utilizado en la ruta: /register[cite: 2]
   */
  register(userData: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, userData);
  }

  /**
   * Solicita el blanqueo de contraseña.
   * Utilizado en la ruta: /recuperar-contraseña[cite: 2]
   */
  recoverPassword(email: string): Observable<void> {
    // El backend enviaría un mail con un token/link. Retorna void (200 OK o 202 Accepted)[cite: 2]
    return this.http.post<void>(`${this.apiUrl}/recover-password`, { email });
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/logout`, null);
  }
}
