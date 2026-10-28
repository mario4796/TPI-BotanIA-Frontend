export type RelationshipType = 'sinergia' | 'incompatible' | string;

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
  return normalized === 'sinergia';
}

export function isIncompatibleRelationship(type: string | undefined | null): boolean {
  if (!type) return false;
  const normalized = type.trim().toLowerCase();
  return (
    normalized === 'incompatible'
  );
}
