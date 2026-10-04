import { Component, input } from '@angular/core';

export interface PlantaFicha {
  id: number | string;
  nombre: string;
  nombreCientifico: string;
  imagenUrl: string;
  etiquetas: string;
  descripcion: string;
  sensor: { conectado: boolean; idUnidad?: string };
  diagnostico: { estado: string; colorTema: string };
  luz: { tipo: string; detalle: string; porcentaje: number };
  humedad: { actual: number; rangoOptimo: string };
  proximaFertilizacion: string;
  calendario: { dia: string; tarea: string; colorTexto: string; esHoy?: boolean }[];
}

export type PlantSheetData = PlantaFicha;

@Component({
  selector: 'app-plant-sheet',
  standalone: true,
  templateUrl: './plant-sheet.html',
  styleUrl: './plant-sheet.css',
})
export class PlantSheet {
  readonly plantaActual = input<PlantaFicha>({
    id: 1,
    nombre: 'Jazmín Común',
    nombreCientifico: 'Jasminum officinale',
    imagenUrl: '/plants/jazmin.png',
    etiquetas: 'Jasminum officinale • Enredadera aromática • Planta de Balcón',
    descripcion:
      'El Jazmín común requiere luz solar directa o filtrada muy brillante y un sustrato rico con excelente drenaje. Nuestra IA monitorea la humedad de la maceta cada 5 minutos para maximizar la fragancia.',
    sensor: { conectado: true, idUnidad: '#04' },
    diagnostico: { estado: 'Saludable', colorTema: 'lime' },
    luz: { tipo: 'Filtrada / Directa', detalle: 'Mínimo 4-6h luz brillante', porcentaje: 80 },
    humedad: { actual: 58, rangoOptimo: '50% - 65%' },
    proximaFertilizacion: '15 de Octubre',
    calendario: [
      {
        dia: 'Lunes',
        tarea: 'Riego Automático Ejecutado (180ml)',
        colorTexto: 'text-lime',
        esHoy: true,
      },
      { dia: 'Miércoles', tarea: 'Limpieza de hojas y control florales', colorTexto: 'text-muted' },
      { dia: 'Viernes', tarea: 'Inspección IA de plagas por foto', colorTexto: 'text-muted' },
      { dia: 'Domingo', tarea: 'Rotación recomendada (luz óptima)', colorTexto: 'text-amber' },
    ],
  });

  getColorStatusDot(): string {
    switch (this.plantaActual().diagnostico.colorTema) {
      case 'lime':
        return 'healthy';
      case 'warning':
        return 'healthy';
      case 'alert':
        return 'white';
      default:
        return 'white';
    }
  }
}

export { PlantSheet as FichaPlanta };
