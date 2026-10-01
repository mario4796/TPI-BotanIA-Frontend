import { Component } from '@angular/core';
// 1. Definimos las interfaces para mantener el tipado estricto
export interface TareaCalendario {
  dia: string;
  tarea: string;
  colorTexto: string; // ej: 'text-lime', 'text-cyan', 'text-muted'
  esHoy?: boolean;
}

export interface PlantaFicha {
  id: number;
  nombre: string;
  nombreCientifico: string;
  imagenUrl: string;
  etiquetas: string;
  descripcion: string;
  sensor: {
    conectado: boolean;
    idUnidad?: string; // ej: '#04'
  };
  diagnostico: {
    estado: string; // 'Saludable', 'Atención', 'Critico'
    colorTema: string; // 'lime', 'warning', 'alert' -> Para inyectar clases dinámicas
  };
  luz: {
    tipo: string;
    detalle: string;
    porcentaje: number;
  };
  humedad: {
    actual: number;
    rangoOptimo: string;
  };
  proximaFertilizacion: string; // ej: '15 de Octubre'
  calendario: TareaCalendario[];
}
@Component({
  imports: [],
  selector: 'app-ficha-oficial',
  styleUrl: './ficha-oficial.css',
  templateUrl: './ficha-oficial.html',
})
export class FichaOficial {
  // 2. Creamos el array con los 3 estados
  plantasBD: PlantaFicha[] = [
    {
      id: 1,
      nombre: 'Jazmín Común',
      nombreCientifico: 'Jasminum officinale',
      imagenUrl: '/plants/jazmin.png',
      etiquetas: 'Jasminum officinale • Enredadera aromática • Planta de Balcón',
      descripcion: 'El Jazmín común requiere luz solar directa o filtrada muy brillante y un sustrato rico con excelente drenaje. Nuestra IA monitorea la humedad de la maceta cada 5 minutos para maximizar la fragancia.',
      sensor: { conectado: true, idUnidad: '#04' },
      diagnostico: { estado: 'Saludable', colorTema: 'lime' },
      luz: { tipo: 'Filtrada / Directa', detalle: 'Mínimo 4-6h luz brillante', porcentaje: 80 },
      humedad: { actual: 58, rangoOptimo: '50% - 65%' },
      proximaFertilizacion: '15 de Octubre',
      calendario: [
        { dia: 'Lunes', tarea: 'Riego Automático Ejecutado (180ml)', colorTexto: 'text-lime', esHoy: true },
        { dia: 'Miércoles', tarea: 'Limpieza de hojas y control florales', colorTexto: 'text-muted' },
        { dia: 'Viernes', tarea: 'Inspección IA de plagas por foto', colorTexto: 'text-muted' },
        { dia: 'Domingo', tarea: 'Rotación recomendada (luz óptima)', colorTexto: 'text-amber' }
      ]
    },
    {
      id: 2,
      nombre: 'Albahaca',
      nombreCientifico: 'Ocimum basilicum',
      imagenUrl: '/plants/albahaca.png',
      etiquetas: 'Ocimum basilicum • Hierba aromática • Interior / Cocina',
      descripcion: 'La albahaca necesita un riego constante pero sin encharcar. Ideal para tener cerca de una ventana soleada en la cocina.',
      sensor: { conectado: false }, // Sin sensor
      diagnostico: { estado: 'Critico', colorTema: 'alert' },
      luz: { tipo: 'Sol directo', detalle: '6-8h de sol pleno', porcentaje: 90 },
      humedad: { actual: 28, rangoOptimo: '50% - 65%' },
      proximaFertilizacion: '22 de Octubre',
      calendario: [
        { dia: 'Martes', tarea: 'Regar de urgencia (Sustrato seco)', colorTexto: 'text-alert', esHoy: true },
        { dia: 'Jueves', tarea: 'Poda de hojas superiores para estimular crecimiento', colorTexto: 'text-muted' }
      ]
    },
    {
      id: 3,
      nombre: 'Suculenta',
      nombreCientifico: 'Echeveria elegans',
      imagenUrl: '/plants/suculenta.png',
      etiquetas: 'Echeveria elegans • Crásula • Exterior',
      descripcion: 'Planta extremadamente resistente a las sequías. Almacena agua en sus hojas, por lo que el exceso de riego es su principal enemigo.',
      sensor: { conectado: true, idUnidad: '#12' },
      diagnostico: { estado: 'Atención requerida', colorTema: 'amber' },
      luz: { tipo: 'Sol parcial', detalle: 'Evitar sol fuerte del mediodía', porcentaje: 60 },
      humedad: { actual: 42, rangoOptimo: '20% - 35%' },
      proximaFertilizacion: '5 de Noviembre',
      calendario: [
        { dia: 'Lunes', tarea: 'Evitar riego esta semana', colorTexto: 'text-amber' },
        { dia: 'Viernes', tarea: 'Control de drenaje de maceta', colorTexto: 'text-muted' }
      ]
    }
  ];

  // 3. Variable que el HTML va a renderizar (por defecto cargamos la posición 0)
  plantaActual: PlantaFicha = this.plantasBD[0];

getColorStatusDot(): string {
  switch (this.plantaActual.diagnostico.colorTema) {
    case 'lime':
      return 'healthy';
    case 'warning':
      return 'healthy'; // O el color que uses para contrastar el amarillo
    case 'alert':
      return 'white'; // <-- CAMBIO CLAVE: antes decía 'alert'
    default:
      return 'white';
  }
}
}
