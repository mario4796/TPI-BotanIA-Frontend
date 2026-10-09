import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface WeatherScenario {
  icon: string;
  condition: string;
  description: string;
  temp: number;
  feelsLike: number;
  min: number;
  max: number;
  humidity: number;
  pressure: number;
  wind: number;
  windDirection: string;
  uvi: number;
  dewPoint: number;
  rainProbability: number;
  alert: { level: string; title: string; detail: string } | null;
  advice: { title: string; detail: string; icon: string };
}

@Component({
  selector: 'app-climate-demo',
  imports: [RouterLink],
  templateUrl: './climate.html',
  styleUrls: [
    './climate.css',
    './climate-hero.css',
    './climate-metrics.css',
    './climate-forecast.css',
    './climate-plants.css',
  ],
})
export class ClimateDemo {
  readonly uvLevels = [2, 4, 6, 8, 10];
  readonly current = signal<WeatherScenario>({
    icon: 'rainy',
    condition: 'Lluvias intermitentes',
    description: 'Precipitaciones durante la tarde',
    temp: 19,
    feelsLike: 18,
    min: 16,
    max: 21,
    humidity: 86,
    pressure: 1007,
    wind: 21,
    windDirection: 'SE',
    uvi: 2,
    dewPoint: 17,
    rainProbability: 85,
    alert: {
      level: 'Precaución',
      title: 'Alerta amarilla por tormentas',
      detail:
        'Se esperan lluvias intensas, ráfagas y posible actividad eléctrica durante la tarde.',
    },
    advice: {
      title: 'Posponé el riego exterior',
      detail:
        'La lluvia prevista puede cubrir las necesidades de hoy. Protegé las plantas sensibles al exceso de agua.',
      icon: 'water_drop',
    },
  });

  readonly hourly = computed(() => {
    const current = this.current();
    return [
      { time: 'Ahora', temp: current.temp, icon: current.icon, pop: current.rainProbability },
      { time: '15:00', temp: current.temp + 1, icon: current.icon, pop: current.rainProbability },
      {
        time: '18:00',
        temp: current.temp - 2,
        icon: 'rainy',
        pop: Math.min(100, current.rainProbability + 5),
      },
      {
        time: '21:00',
        temp: current.temp - 4,
        icon: 'cloud',
        pop: Math.max(5, current.rainProbability - 10),
      },
      {
        time: '00:00',
        temp: current.min + 1,
        icon: 'bedtime',
        pop: Math.max(5, current.rainProbability - 15),
      },
      { time: '03:00', temp: current.min, icon: 'bedtime', pop: 5 },
    ];
  });

  readonly daily = [
    { day: 'Hoy', icon: 'partly_cloudy_day', min: 17, max: 26, pop: 10 },
    { day: 'Domingo', icon: 'sunny', min: 18, max: 28, pop: 5 },
    { day: 'Lunes', icon: 'rainy', min: 16, max: 22, pop: 70 },
    { day: 'Martes', icon: 'cloud', min: 15, max: 21, pop: 35 },
    { day: 'Miércoles', icon: 'sunny', min: 16, max: 25, pop: 10 },
    { day: 'Jueves', icon: 'partly_cloudy_day', min: 18, max: 27, pop: 20 },
    { day: 'Viernes', icon: 'air', min: 17, max: 24, pop: 15 },
  ];

  readonly plantImpacts = [
    {
      name: 'Albahaca',
      place: 'Balcón',
      status: 'Atención',
      tone: 'warning',
      icon: 'eco',
      action: 'Mover bajo techo para evitar exceso de agua.',
    },
    {
      name: 'Monstera',
      place: 'Living',
      status: 'Sin cambios',
      tone: 'ok',
      icon: 'psychiatry',
      action: 'El clima exterior no requiere ajustes.',
    },
    {
      name: 'Suculenta',
      place: 'Galería',
      status: 'Atención',
      tone: 'warning',
      icon: 'potted_plant',
      action: 'Comprobar que la maceta drene correctamente.',
    },
  ];

  humidityLabel(value: number): string {
    if (value < 40) return 'Ambiente seco';
    if (value > 75) return 'Humedad alta';
    return 'Nivel confortable';
  }

  windLabel(value: number): string {
    if (value < 12) return 'Brisa suave';
    if (value < 29) return 'Brisa moderada';
    return 'Viento fuerte';
  }

  windRotation(direction: string): string {
    const rotations: Record<string, number> = {
      N: 0,
      NE: 45,
      E: 90,
      SE: 135,
      S: 180,
      SO: 225,
      O: 270,
      NO: 315,
    };
    return `rotate(${rotations[direction] ?? 0}deg)`;
  }

  uvLabel(value: number): string {
    if (value >= 8) return 'Muy alto';
    if (value >= 6) return 'Alto';
    if (value >= 3) return 'Moderado';
    return 'Bajo';
  }

  pressurePosition(value: number): number {
    return Math.min(100, Math.max(0, ((value - 980) / 60) * 100));
  }

  pressureLabel(value: number): string {
    if (value < 1000) return 'Presión baja';
    if (value > 1025) return 'Presión alta';
    return 'Rango habitual';
  }

  plantImage(name: string): string {
    const images: Record<string, string> = {
      Albahaca: '/plants/plant-albahaca.jpg',
      Monstera: '/plants/plant-monstera.jpg',
      Suculenta: '/plants/plant-suculenta.jpg',
    };
    return images[name] ?? '/plants/plant-suculenta.jpg';
  }
}
