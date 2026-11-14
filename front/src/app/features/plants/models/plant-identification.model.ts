export interface PlantIdentificationResponse {
  planta: string | null;
  confianza: 'alta' | 'media' | 'baja';
  advertencias: string[];
  habito: string | null;
  diagnosticoVisual: string | null;
  fichaPlanta: {
    nombreCientifico: string | null;
    tipoPlanta: string | null;
    demandaAgua: 'baja' | 'media' | 'alta' | 'desconocida';
    luzRecomendada: string | null;
    humedadSueloRecomendada: string | null;
    temperaturaAmbienteRecomendada: string | null;
    humedadAmbienteRecomendada: string | null;
    sustratoRecomendado: string | null;
    criterioRiego: string | null;
  };
}
