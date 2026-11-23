// Expresiones regulares estándar y robustas
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^[\d\s\-\+\(\)]{7,15}$/;

export type PasswordStrengthLevel = 'empty' | 'weak' | 'medium' | 'strong';

export interface PasswordStrength {
  level: PasswordStrengthLevel;
  score: number;
  percentage: number;
  label: string;
}

export class CustomValidators {
  static isValidEmail(email: string): boolean {
    if (!email) return false;
    return EMAIL_REGEX.test(email.trim());
  }

  static isValidPhone(phone: string): boolean {
    // Si está vacío es válido porque el teléfono es opcional
    if (!phone || phone.trim() === '') return true;
    return PHONE_REGEX.test(phone.trim());
  }

  static isValidBirthDate(value: string | Date | null): boolean {
    if (!value) return false;
    const birthDate = value instanceof Date ? value : new Date(value);
    const today = new Date();
    
    // Validar que sea una fecha real
    if (isNaN(birthDate.getTime())) return false;

    // No puede ser una fecha en el futuro
    if (birthDate > today) return false;

    return true;
  }

  static isOlderThan10Years(value: string | Date | null): boolean {
    if (!value) return false;
    const birthDate = value instanceof Date ? value : new Date(value);
    const today = new Date();

    if (isNaN(birthDate.getTime())) return false;

    // Calcular la edad exacta
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return age >= 10;
  }

  static getPasswordStrength(password: string): PasswordStrength {
    if (!password) {
      return { level: 'empty', score: 0, percentage: 0, label: 'Sin evaluar' };
    }

    const hasLowercase = /[a-záéíóúñ]/.test(password);
    const hasUppercase = /[A-ZÁÉÍÓÚÑ]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSymbol = /[^A-Za-zÁÉÍÓÚÑáéíóúñ\d\s]/.test(password);
    const hasCommonPattern = CustomValidators.hasCommonPasswordPattern(password);
    const hasRequiredCharacters = hasLowercase && hasUppercase && hasNumber && hasSymbol;

    let score = password.length >= 16 ? 3 : password.length >= 12 ? 2 : password.length >= 8 ? 1 : 0;
    score += hasLowercase && hasUppercase ? 1 : 0;
    score += hasNumber ? 1 : 0;
    score += hasSymbol ? 1 : 0;

    if (hasCommonPattern) {
      score = Math.min(score, 1);
    }

    if (score >= 5 && password.length >= 12 && hasRequiredCharacters && !hasCommonPattern) {
      return { level: 'strong', score, percentage: 100, label: 'Alta' };
    }

    if (score >= 3) {
      return { level: 'medium', score, percentage: 60, label: 'Media' };
    }

    return { level: 'weak', score, percentage: 30, label: 'Débil' };
  }

  static getPasswordErrorMessage(password: string): string {
    if (!password) {
      return '';
    }

    const missingRequirements: string[] = [];
    if (password.length < 12) missingRequirements.push('12 caracteres como mínimo');
    if (!/[a-záéíóúñ]/.test(password)) missingRequirements.push('una minúscula');
    if (!/[A-ZÁÉÍÓÚÑ]/.test(password)) missingRequirements.push('una mayúscula');
    if (!/\d/.test(password)) missingRequirements.push('un número');
    if (!/[^A-Za-zÁÉÍÓÚÑáéíóúñ\d\s]/.test(password)) missingRequirements.push('un símbolo');
    if (CustomValidators.hasCommonPasswordPattern(password)) {
      missingRequirements.push('evitar patrones comunes o repeticiones');
    }

    return missingRequirements.length
      ? `La contraseña necesita ${missingRequirements.join(', ')}.`
      : '';
  }

  static hasCommonPasswordPattern(password: string): boolean {
    const normalized = password
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    return (
      /password|contrasena|qwerty|admin|welcome|letmein/.test(normalized) ||
      /(?:0123|1234|2345|3456|4567|5678|6789|abcd|qwer)/.test(normalized) ||
      /(.)\1{2,}/.test(normalized)
    );
  }
}
