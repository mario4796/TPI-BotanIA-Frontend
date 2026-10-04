import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { SeedSheet, Semilla } from '../../components/seed-sheet/seed-sheet';
import { PlantSheet, PlantaFicha } from '../../components/plant-sheet/plant-sheet';

// 1. Creamos un Union Type para el array mixto.
// Le agregamos un campo 'tipo' a cada interfaz solo para el Mock.
type PlantaMock = PlantaFicha & { tipo: 'planta' };
type SemillaMock = Semilla & { tipo: 'semilla' };
type RegistroBotanico = PlantaMock | SemillaMock;

@Component({
  selector: 'app-plant-detail',
  standalone: true,
  imports: [SeedSheet, PlantSheet],
  templateUrl: './plant-detail.html',
  styleUrl: './plant-detail.css',
})
export class PlantDetail implements OnInit {
  private route = inject(ActivatedRoute);

  readonly isLoading = signal<boolean>(true);
  readonly registroActual = signal<any>(null);
  readonly tipoRegistro = signal<'planta' | 'semilla' | null>(null);

  // 2. El Array Mixto Tipado
  private dbMock: RegistroBotanico[] = [
    {
      tipo: 'planta', // Discriminador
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
        {
          dia: 'Miércoles',
          tarea: 'Limpieza de hojas y control florales',
          colorTexto: 'text-muted',
        },
        { dia: 'Viernes', tarea: 'Inspección IA de plagas por foto', colorTexto: 'text-muted' },
        { dia: 'Domingo', tarea: 'Rotación recomendada (luz óptima)', colorTexto: 'text-amber' },
      ],
    },
    {
      tipo: 'planta',
      id: 2,
      nombre: 'Albahaca',
      nombreCientifico: 'Ocimum basilicum',
      imagenUrl: '/plants/albahaca.png',
      etiquetas: 'Ocimum basilicum • Hierba aromática • Interior / Cocina',
      descripcion:
        'La albahaca necesita un riego constante pero sin encharcar. Ideal para tener cerca de una ventana soleada en la cocina.',
      sensor: { conectado: false },
      diagnostico: { estado: 'Critico', colorTema: 'alert' },
      luz: { tipo: 'Sol directo', detalle: '6-8h de sol pleno', porcentaje: 90 },
      humedad: { actual: 28, rangoOptimo: '50% - 65%' },
      proximaFertilizacion: '22 de Octubre',
      calendario: [
        {
          dia: 'Martes',
          tarea: 'Regar de urgencia (Sustrato seco)',
          colorTexto: 'text-alert',
          esHoy: true,
        },
        {
          dia: 'Jueves',
          tarea: 'Poda de hojas superiores para estimular crecimiento',
          colorTexto: 'text-muted',
        },
      ],
    },
    {
      tipo: 'planta',
      id: 3,
      nombre: 'Suculenta',
      nombreCientifico: 'Echeveria elegans',
      imagenUrl: '/plants/suculenta.png',
      etiquetas: 'Echeveria elegans • Crásula • Exterior',
      descripcion:
        'Planta extremadamente resistente a las sequías. Almacena agua en sus hojas, por lo que el exceso de riego es su principal enemigo.',
      sensor: { conectado: true, idUnidad: '#12' },
      diagnostico: { estado: 'Atención requerida', colorTema: 'amber' },
      luz: { tipo: 'Sol parcial', detalle: 'Evitar sol fuerte del mediodía', porcentaje: 60 },
      humedad: { actual: 42, rangoOptimo: '20% - 35%' },
      proximaFertilizacion: '5 de Noviembre',
      calendario: [
        { dia: 'Lunes', tarea: 'Evitar riego esta semana', colorTexto: 'text-amber' },
        { dia: 'Viernes', tarea: 'Control de drenaje de maceta', colorTexto: 'text-muted' },
      ],
    },
    {
      tipo: 'semilla', // Discriminador clave
      id: 4, // Ahora podés usar el 4 tranquilamente
      nombre: 'Tomate Platense',
      nombreCientifico: 'Solanum lycopersicum',
      imagenUrl: '/plants/seedling.png',
      fechaSiembra: '2026-09-29',
      ubicacion: 'Almácigo Cocina',
      diasEstimadosGerminacion: 14,
      regadaHoy: false,
      notas: 'Semillas orgánicas guardadas de la temporada anterior.',
    },
  ];

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.cargarFicha(id);
  }

  private cargarFicha(id: string | null): void {
    setTimeout(() => {
      // 3. Convertimos el ID de la URL a número
      const idNumerico = Number(id);

      // 4. Buscamos en toda la base de datos (sea planta o semilla)
      const registroEncontrado = this.dbMock.find((r) => r.id === idNumerico);

      if (registroEncontrado) {
        // 5. Seteamos el tipo (para que el HTML sepa qué dibujar) y guardamos la data
        this.tipoRegistro.set(registroEncontrado.tipo);
        this.registroActual.set(registroEncontrado);
      } else {
        // Fallback por si ponen un ID que no existe (ej: /ficha/99)
        this.tipoRegistro.set('planta');
        this.registroActual.set(this.dbMock[0]);
      }

      this.isLoading.set(false);
    }, 1000);
  }
}

export { PlantDetail as FichaOficial };
