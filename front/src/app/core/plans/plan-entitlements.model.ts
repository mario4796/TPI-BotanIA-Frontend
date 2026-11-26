import { HttpErrorResponse } from '@angular/common/http';

export type PlanTier = 'freemium' | 'premium';

/**
 * Ruta de destino para suscribirse o cambiar a Plan Premium.
 * Permanecerá en null hasta que el equipo de suscripción publique la pantalla definitiva.
 */
export const PREMIUM_UPGRADE_ROUTE: string | null = null;

export interface HealthScanQuota {
  isUnlimited: boolean;
  monthlyUsed: number;
  monthlyLimit: number | null;
  monthlyRemaining: number | null;
  plantUsed: number | null;
  plantLimit: number | null;
  plantRemaining: number | null;
  resetsAt: string;
}

export interface PlanEntitlements {
  planTier: PlanTier;
  isPremium: boolean;
  maxLocations: number | null;
  currentLocationsCount: number;
  storeDiscountPercent: number;
  telegramEnabled: boolean;
  plantCompatibilityEnabled: boolean;
  healthScans: HealthScanQuota;
}

export interface PlanErrorDetail {
  code: string;
  feature: string;
  detail: string;
  used?: number;
  limit?: number;
  resetsAt?: string;
}

export function calculateDiscountedUnitPrice(
  unitPrice: number,
  discountPercent: number,
): number {
  const clamped = Math.max(0, Math.min(100, discountPercent));
  if (clamped <= 0) {
    return Math.round(unitPrice * 100) / 100;
  }
  const raw = unitPrice * (1 - clamped / 100);
  // Redondeo simétrico a 2 decimales (equivalente a MidpointRounding.AwayFromZero en backend)
  return Math.round((raw + Number.EPSILON) * 100) / 100;
}

export function parsePlanError(error: unknown): PlanErrorDetail | null {
  if (!(error instanceof HttpErrorResponse) || error.status !== 403) {
    return null;
  }

  const body = error.error;
  if (!body || typeof body !== 'object') {
    return null;
  }

  const record = body as Record<string, unknown>;
  const code = typeof record['code'] === 'string' ? record['code'] : '';
  const feature = typeof record['feature'] === 'string' ? record['feature'] : '';
  const detail =
    typeof record['detail'] === 'string' && record['detail'].trim()
      ? record['detail'].trim()
      : 'Esta función requiere Plan Premium.';

  if (!code && !feature) {
    return null;
  }

  return {
    code,
    feature,
    detail,
    used: typeof record['used'] === 'number' ? record['used'] : undefined,
    limit: typeof record['limit'] === 'number' ? record['limit'] : undefined,
    resetsAt: typeof record['resetsAt'] === 'string' ? record['resetsAt'] : undefined,
  };
}
