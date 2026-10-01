import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

type ScenarioId = 'templado' | 'lluvia' | 'calor' | 'frio';

interface WeatherScenario {
  id: ScenarioId;
  label: string;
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
  visibility: number;
  clouds: number;
  dewPoint: number;
  sunrise: string;
  sunset: string;
  rainProbability: number;
  alert: { level: string; title: string; detail: string } | null;
  advice: { title: string; detail: string; icon: string };
}

@Component({
  selector: 'app-climate',
  imports: [RouterLink],
  templateUrl: './climate.html',
  styleUrl: './climate.css',
})
export class Climate {
  readonly selectedScenario = signal<ScenarioId>('templado');
  readonly scenarios: WeatherScenario[] = [
    {
      id: 'templado', label: 'Templado', icon: 'partly_cloudy_day', condition: 'Parcialmente nublado',
      description: 'Una tarde estable y agradable', temp: 24, feelsLike: 24, min: 17, max: 26,
      humidity: 62, pressure: 1016, wind: 12, windDirection: 'NE', uvi: 5, visibility: 10,
      clouds: 38, dewPoint: 16, sunrise: '06:34', sunset: '18:55', rainProbability: 10, alert: null,
      advice: { title: 'Un buen día para revisar el sustrato', detail: 'Las condiciones son suaves. Regá únicamente las plantas cuya tierra esté seca al tacto.', icon: 'eco' },
    },
    {
      id: 'lluvia', label: 'Lluvia', icon: 'rainy', condition: 'Lluvias intermitentes',
      description: 'Precipitaciones durante la tarde', temp: 19, feelsLike: 18, min: 16, max: 21,
      humidity: 86, pressure: 1007, wind: 21, windDirection: 'SE', uvi: 2, visibility: 6,
      clouds: 92, dewPoint: 17, sunrise: '06:35', sunset: '18:54', rainProbability: 85,
      alert: { level: 'Precaución', title: 'Alerta amarilla por tormentas', detail: 'Se esperan lluvias intensas, ráfagas y posible actividad eléctrica durante la tarde.' },
      advice: { title: 'Posponé el riego exterior', detail: 'La lluvia prevista puede cubrir las necesidades de hoy. Protegé las plantas sensibles al exceso de agua.', icon: 'water_drop' },
    },
    {
      id: 'calor', label: 'Calor', icon: 'sunny', condition: 'Calor intenso',
      description: 'Temperaturas elevadas y aire seco', temp: 34, feelsLike: 37, min: 24, max: 36,
      humidity: 31, pressure: 1009, wind: 17, windDirection: 'N', uvi: 9, visibility: 10,
      clouds: 8, dewPoint: 14, sunrise: '06:31', sunset: '18:58', rainProbability: 0,
      alert: { level: 'Importante', title: 'Alerta naranja por temperaturas extremas', detail: 'El calor puede tener un efecto moderado a alto en la salud. Extremá los cuidados durante las horas centrales.' },
      advice: { title: 'Protegé las plantas del sol del mediodía', detail: 'Mové las macetas sensibles a luz indirecta y controlá la humedad al final de la tarde.', icon: 'wb_shade' },
    },
    {
      id: 'frio', label: 'Frío', icon: 'cloudy_snowing', condition: 'Descenso marcado',
      description: 'Mañana fría con riesgo de helada', temp: 5, feelsLike: 2, min: 1, max: 11,
      humidity: 76, pressure: 1024, wind: 14, windDirection: 'SO', uvi: 3, visibility: 9,
      clouds: 54, dewPoint: 1, sunrise: '06:42', sunset: '18:46', rainProbability: 15,
      alert: { level: 'Urgente', title: 'Alerta roja por temperaturas extremas de frío', detail: 'El frío extremo puede tener un efecto alto a extremo en la salud. Evitá la exposición prolongada.' },
      advice: { title: 'Resguardá las especies sensibles', detail: 'Evitá regar durante la noche y alejales las corrientes de aire frío.', icon: 'ac_unit' },
    },
  ];

  readonly current = computed(() =>
    this.scenarios.find((scenario) => scenario.id === this.selectedScenario())!,
  );

  readonly hourly = computed(() => {
    const current = this.current();
    return [
      { time: 'Ahora', temp: current.temp, icon: current.icon, pop: current.rainProbability },
      { time: '15:00', temp: current.temp + 1, icon: current.icon, pop: current.rainProbability },
      { time: '18:00', temp: current.temp - 2, icon: current.id === 'lluvia' ? 'rainy' : 'partly_cloudy_day', pop: Math.min(100, current.rainProbability + 5) },
      { time: '21:00', temp: current.temp - 4, icon: 'cloud', pop: Math.max(5, current.rainProbability - 10) },
      { time: '00:00', temp: current.min + 1, icon: 'bedtime', pop: Math.max(5, current.rainProbability - 15) },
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

  readonly plantImpacts = computed(() => {
    const id = this.selectedScenario();
    if (id === 'lluvia') return [
      { name: 'Albahaca', place: 'Balcón', status: 'Atención', tone: 'warning', icon: 'eco', action: 'Mover bajo techo para evitar exceso de agua.' },
      { name: 'Monstera', place: 'Living', status: 'Sin cambios', tone: 'ok', icon: 'psychiatry', action: 'El clima exterior no requiere ajustes.' },
      { name: 'Suculenta', place: 'Galería', status: 'Atención', tone: 'warning', icon: 'potted_plant', action: 'Comprobar que la maceta drene correctamente.' },
    ];
    if (id === 'calor') return [
      { name: 'Albahaca', place: 'Balcón', status: 'Prioridad', tone: 'danger', icon: 'eco', action: 'Mover a sol parcial y revisar al atardecer.' },
      { name: 'Monstera', place: 'Living', status: 'Atención', tone: 'warning', icon: 'psychiatry', action: 'Alejar del vidrio y mantener luz indirecta.' },
      { name: 'Suculenta', place: 'Galería', status: 'Estable', tone: 'ok', icon: 'potted_plant', action: 'No regar si el sustrato continúa húmedo.' },
    ];
    if (id === 'frio') return [
      { name: 'Albahaca', place: 'Balcón', status: 'Prioridad', tone: 'danger', icon: 'eco', action: 'Ingresar antes del anochecer.' },
      { name: 'Monstera', place: 'Living', status: 'Atención', tone: 'warning', icon: 'psychiatry', action: 'Alejar de ventanas y corrientes frías.' },
      { name: 'Suculenta', place: 'Galería', status: 'Atención', tone: 'warning', icon: 'potted_plant', action: 'Evitar el riego nocturno.' },
    ];
    return [
      { name: 'Albahaca', place: 'Balcón', status: 'Revisar hoy', tone: 'warning', icon: 'eco', action: 'Comprobar la humedad antes de regar.' },
      { name: 'Monstera', place: 'Living', status: 'Estable', tone: 'ok', icon: 'psychiatry', action: 'Mantener su rutina habitual.' },
      { name: 'Suculenta', place: 'Galería', status: 'Estable', tone: 'ok', icon: 'potted_plant', action: 'No necesita cambios por el clima.' },
    ];
  });

  plantImage(name: string): string {
    const images: Record<string, string> = {
      Albahaca: '/plants/plant-albahaca.jpg',
      Monstera: '/plants/plant-monstera.jpg',
      Suculenta: '/plants/plant-suculenta.jpg',
    };
    return images[name] ?? '/plants/plant-suculenta.jpg';
  }
}
