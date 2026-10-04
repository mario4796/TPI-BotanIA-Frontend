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

@Component({
  selector: 'app-ficha-planta',
  standalone: true,
  templateUrl: './ficha-planta.html',
  styleUrls: ['./ficha-planta.css']
})
export class FichaPlanta {
  
  // ¡CLAVE! Ahora plantaActual es un input que viene de afuera
  // Le ponemos datos por defecto (Mock) solo para que no tire error si el padre tarda en pasárselo,
  // pero el padre SIEMPRE va a pisar estos datos.
  readonly plantaActual = input<PlantaFicha>({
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
    });

  // Al usar input(), para leer las propiedades en TS tenés que poner los paréntesis: this.plantaActual().propiedad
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