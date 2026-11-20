import { PlantPhotoTimelineEntry } from '../services/plant-diagnosis-api.service';

export function photoKindLabel(kind: string): string {
  if (kind === 'profile') {
    return 'Foto inicial';
  }
  if (kind === 'diagnosis') {
    return 'Seguimiento';
  }
  return 'Foto';
}

export function photoHealthLabel(status: PlantPhotoTimelineEntry['healthStatus']): string {
  switch (status) {
    case 'healthy':
      return 'Saludable';
    case 'recovering':
      return 'Recuperándose';
    case 'stable':
      return 'Estable';
    case 'mild_stress':
      return 'Atención';
    case 'worsening':
      return 'Empeorando';
    case 'critical':
      return 'Crítico';
    case 'unknown':
    case null:
      return 'Sin diagnóstico';
  }
}

export function photoHealthTone(
  status: PlantPhotoTimelineEntry['healthStatus'],
): 'healthy' | 'attention' | 'critical' | 'neutral' {
  switch (status) {
    case 'healthy':
    case 'recovering':
      return 'healthy';
    case 'mild_stress':
    case 'worsening':
      return 'attention';
    case 'critical':
      return 'critical';
    default:
      return 'neutral';
  }
}
