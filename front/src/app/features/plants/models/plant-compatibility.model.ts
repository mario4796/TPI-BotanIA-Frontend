export type RelationshipType = 'sinergia' | 'incompatible' | 'synergy' | 'conflict' | string;

export interface CompatibilityDetailDto {
  relationshipType: RelationshipType;
  companionPlantName: string;
  reason: string;
}

export interface LocationAreaCompatibilityDto {
  locationId: string;
  locationName: string;
  details: CompatibilityDetailDto[];
}

export function isSynergyRelationship(type: string | undefined | null): boolean {
  if (!type) return false;
  const normalized = type.trim().toLowerCase();
  return normalized === 'sinergia' || normalized === 'synergy' || normalized === 'beneficial';
}

export function isIncompatibleRelationship(type: string | undefined | null): boolean {
  if (!type) return false;
  const normalized = type.trim().toLowerCase();
  return (
    normalized === 'incompatible' ||
    normalized === 'conflict' ||
    normalized === 'antagonistic' ||
    normalized === 'harmful'
  );
}
