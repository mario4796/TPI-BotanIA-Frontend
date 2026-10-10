// Expresiones regulares estándar y robustas
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^[\d\s\-\+\(\)]{7,15}$/;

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

  static isValidBirthDate(dateString: string): boolean {
    if (!dateString) return false;
    const birthDate = new Date(dateString);
    const today = new Date();
    
    // Validar que sea una fecha real
    if (isNaN(birthDate.getTime())) return false;

    // No puede ser una fecha en el futuro
    if (birthDate > today) return false;

    return true;
  }

  static isOlderThan10Years(dateString: string): boolean {
    if (!dateString) return false;
    const birthDate = new Date(dateString);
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
}