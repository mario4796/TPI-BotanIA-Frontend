import { PlantIdentificationResponse } from '../../../models/plant-identification.model';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 12 * 1024 * 1024;

export function validatePlantPhotoFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'El formato debe ser JPG, PNG o WEBP.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'La imagen no puede superar los 12 MB.';
  }
  return null;
}

export function readFileAsDataUrl(
  file: File,
  onLoad: (dataUrl: string) => void,
  onError?: () => void,
): void {
  const reader = new FileReader();
  reader.onload = () => onLoad(reader.result as string);
  if (onError) {
    reader.onerror = onError;
  }
  reader.readAsDataURL(file);
}

export function mergePlantNetResult(
  previous: PlantIdentificationResponse | null,
  plantNet: PlantIdentificationResponse,
): PlantIdentificationResponse {
  if (!previous) {
    return plantNet;
  }

  const didNotIdentify = plantNet.planta?.toLocaleLowerCase() === 'indeterminada';

  return {
    ...plantNet,
    planta: didNotIdentify ? previous.planta : plantNet.planta,
    confianza: didNotIdentify ? previous.confianza : plantNet.confianza,
    habito: plantNet.habito ?? previous.habito,
    advertencias: [...new Set([...previous.advertencias, ...plantNet.advertencias])],
    diagnosticoVisual: plantNet.diagnosticoVisual ?? previous.diagnosticoVisual,
    fichaPlanta: {
      ...previous.fichaPlanta,
      ...plantNet.fichaPlanta,
      nombreCientifico: didNotIdentify
        ? previous.fichaPlanta.nombreCientifico
        : (plantNet.fichaPlanta.nombreCientifico ?? previous.fichaPlanta.nombreCientifico),
      tipoPlanta: plantNet.fichaPlanta.tipoPlanta ?? previous.fichaPlanta.tipoPlanta,
      demandaAgua:
        plantNet.fichaPlanta.demandaAgua === 'desconocida'
          ? previous.fichaPlanta.demandaAgua
          : plantNet.fichaPlanta.demandaAgua,
      luzRecomendada: plantNet.fichaPlanta.luzRecomendada ?? previous.fichaPlanta.luzRecomendada,
      humedadSueloRecomendada:
        plantNet.fichaPlanta.humedadSueloRecomendada ?? previous.fichaPlanta.humedadSueloRecomendada,
      temperaturaAmbienteRecomendada:
        plantNet.fichaPlanta.temperaturaAmbienteRecomendada
        ?? previous.fichaPlanta.temperaturaAmbienteRecomendada,
      humedadAmbienteRecomendada:
        plantNet.fichaPlanta.humedadAmbienteRecomendada ?? previous.fichaPlanta.humedadAmbienteRecomendada,
      sustratoRecomendado:
        plantNet.fichaPlanta.sustratoRecomendado ?? previous.fichaPlanta.sustratoRecomendado,
      criterioRiego: plantNet.fichaPlanta.criterioRiego ?? previous.fichaPlanta.criterioRiego,
    },
  };
}
