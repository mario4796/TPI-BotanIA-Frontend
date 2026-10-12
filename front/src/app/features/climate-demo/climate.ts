import { Component, computed, signal } from '@angular/core';
import { CarouselModule } from '@openng/optimus-ui/carousel';
import { RouterLink } from '@angular/router';

interface WeatherScenario {
  id: string;
  label: string;
  summary: string;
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
  rainProbability: number;
  advice: { title: string; detail: string; icon: string };
  plants: DemoPlantImpact[];
}

interface DemoPlantImpact {
  name: string;
  environment: 'Interior' | 'Semicubierto' | 'Exterior';
  status: 'Crítico' | 'Atención' | 'Sin cambios';
  tone: 'danger' | 'warning' | 'ok';
  action: string;
}

interface SeasonalCareCard {
  season: 'autumn' | 'winter' | 'spring' | 'summer';
  seasonLabel: string;
  icon: string;
  title: string;
  detail: string;
}

@Component({
  selector: 'app-climate-demo',
  imports: [RouterLink, CarouselModule],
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
  readonly scenarios: WeatherScenario[] = [
    this.createScenario({
      id: 'stable',
      label: 'Tiempo estable',
      summary: 'Sin cambios generales',
      icon: 'sunny',
      condition: 'Cielo claro',
      description: 'Condiciones estables durante el día',
      temp: 23,
      feelsLike: 23,
      min: 17,
      max: 26,
      humidity: 55,
      pressure: 1018,
      wind: 8,
      windDirection: 'E',
      rainProbability: 5,
      advice: {
        title: 'Mantené los cuidados habituales',
        detail:
          'No se detectan condiciones meteorológicas que requieran un cambio general. Revisá cada planta antes de regar.',
        icon: 'eco',
      },
      plants: this.plants('Sin cambios', 'El clima no requiere ajustes en sus cuidados.'),
    }),
    this.createScenario({
      id: 'rain',
      label: 'Lluvia probable',
      summary: 'Riego exterior en pausa',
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
      rainProbability: 85,
      advice: {
        title: 'Posponé el riego exterior',
        detail:
          'La lluvia prevista puede cubrir parte de las necesidades de hoy. Comprobá el sustrato después del evento.',
        icon: 'water_drop',
      },
      plants: [
        this.plant(
          'Albahaca',
          'Exterior',
          'Atención',
          'Mover bajo techo para evitar exceso de agua.',
        ),
        this.plant('Monstera', 'Interior', 'Sin cambios', 'El clima exterior no requiere ajustes.'),
        this.plant(
          'Suculenta',
          'Semicubierto',
          'Atención',
          'Comprobar que la maceta drene correctamente.',
        ),
      ],
    }),
    this.createScenario({
      id: 'storm',
      label: 'Tormenta y viento',
      summary: 'Macetas expuestas en riesgo',
      icon: 'thunderstorm',
      condition: 'Tormenta eléctrica',
      description: 'Lluvia intensa y ráfagas próximas',
      temp: 18,
      feelsLike: 16,
      min: 14,
      max: 20,
      humidity: 92,
      pressure: 992,
      wind: 46,
      windDirection: 'SO',
      rainProbability: 95,
      advice: {
        title: 'Resguardá las plantas expuestas',
        detail:
          'Asegurá las macetas livianas y protegé las especies sensibles al viento, el granizo y el exceso de agua.',
        icon: 'thunderstorm',
      },
      plants: [
        this.plant(
          'Albahaca',
          'Exterior',
          'Crítico',
          'Llevar a un sector protegido antes de la tormenta.',
        ),
        this.plant('Monstera', 'Interior', 'Sin cambios', 'Mantener alejada de ventanas abiertas.'),
        this.plant(
          'Suculenta',
          'Semicubierto',
          'Atención',
          'Asegurar la maceta y revisar el drenaje.',
        ),
      ],
    }),
    this.createScenario({
      id: 'heat',
      label: 'Calor intenso',
      summary: 'Protección del sol fuerte',
      icon: 'sunny',
      condition: 'Calor y cielo despejado',
      description: 'Temperaturas altas durante la tarde',
      temp: 33,
      feelsLike: 36,
      min: 24,
      max: 36,
      humidity: 42,
      pressure: 1012,
      wind: 10,
      windDirection: 'N',
      rainProbability: 5,
      advice: {
        title: 'Protegé las plantas del calor',
        detail:
          'Evitá el sol intenso del mediodía y revisá el sustrato en las horas más frescas sin regar por rutina.',
        icon: 'sunny',
      },
      plants: [
        this.plant(
          'Albahaca',
          'Exterior',
          'Atención',
          'Dar sombra durante las horas de mayor radiación.',
        ),
        this.plant(
          'Monstera',
          'Interior',
          'Atención',
          'Alejar del vidrio caliente y revisar humedad.',
        ),
        this.plant(
          'Suculenta',
          'Semicubierto',
          'Sin cambios',
          'Mantener el control habitual del sustrato.',
        ),
      ],
    }),
    this.createScenario({
      id: 'cold',
      label: 'Frío intenso',
      summary: 'Especies sensibles a resguardo',
      icon: 'ac_unit',
      condition: 'Descenso de temperatura',
      description: 'Mínimas cercanas al punto de helada',
      temp: 5,
      feelsLike: 2,
      min: 1,
      max: 10,
      humidity: 68,
      pressure: 1028,
      wind: 17,
      windDirection: 'S',
      rainProbability: 15,
      advice: {
        title: 'Resguardá las especies sensibles',
        detail:
          'Alejá las plantas delicadas de corrientes frías y evitá que sus hojas toquen vidrios helados.',
        icon: 'ac_unit',
      },
      plants: [
        this.plant(
          'Albahaca',
          'Exterior',
          'Crítico',
          'Llevar a resguardo antes del descenso nocturno.',
        ),
        this.plant('Monstera', 'Interior', 'Atención', 'Separar de ventanas y corrientes frías.'),
        this.plant(
          'Suculenta',
          'Semicubierto',
          'Atención',
          'Proteger de heladas y reducir el riego.',
        ),
      ],
    }),
    this.createScenario({
      id: 'humid',
      label: 'Humedad alta',
      summary: 'Mayor ventilación',
      icon: 'foggy',
      condition: 'Niebla y humedad',
      description: 'Ambiente muy húmedo y poca ventilación',
      temp: 17,
      feelsLike: 17,
      min: 14,
      max: 20,
      humidity: 94,
      pressure: 1015,
      wind: 4,
      windDirection: 'E',
      rainProbability: 25,
      advice: {
        title: 'Evitá el exceso de humedad',
        detail:
          'Favorecé la ventilación y comprobá que la capa superior del sustrato se haya secado antes de regar.',
        icon: 'humidity_high',
      },
      plants: [
        this.plant(
          'Albahaca',
          'Exterior',
          'Atención',
          'Separar las hojas y favorecer la circulación de aire.',
        ),
        this.plant(
          'Monstera',
          'Interior',
          'Atención',
          'Ventilar el ambiente sin exponerla a frío.',
        ),
        this.plant(
          'Suculenta',
          'Semicubierto',
          'Crítico',
          'Suspender el riego y comprobar el drenaje.',
        ),
      ],
    }),
    this.createScenario({
      id: 'dry',
      label: 'Ambiente seco',
      summary: 'Control de hidratación',
      icon: 'humidity_low',
      condition: 'Aire seco',
      description: 'Humedad ambiental baja durante el día',
      temp: 27,
      feelsLike: 26,
      min: 19,
      max: 29,
      humidity: 28,
      pressure: 1021,
      wind: 14,
      windDirection: 'NO',
      rainProbability: 0,
      advice: {
        title: 'Vigilá la sequedad del ambiente',
        detail:
          'Revisá primero el sustrato y agrupá las plantas que requieren más humedad, sin pulverizar por rutina.',
        icon: 'humidity_low',
      },
      plants: [
        this.plant(
          'Albahaca',
          'Exterior',
          'Atención',
          'Comprobar el sustrato al final de la tarde.',
        ),
        this.plant(
          'Monstera',
          'Interior',
          'Atención',
          'Alejar de calefacción y agrupar con otras plantas.',
        ),
        this.plant(
          'Suculenta',
          'Semicubierto',
          'Sin cambios',
          'No aumentar el riego solo por el aire seco.',
        ),
      ],
    }),
  ];

  readonly current = signal<WeatherScenario>(this.scenarios[1]);

  readonly hourly = computed(() => {
    const current = this.current();
    const hasPrecipitation = current.rainProbability >= 40;
    const laterIcon = hasPrecipitation ? 'cloud' : current.id === 'stable' ? 'sunny' : current.icon;
    return [
      { time: 'Ahora', temp: current.temp, icon: current.icon, pop: current.rainProbability },
      { time: '15:00', temp: current.temp + 1, icon: current.icon, pop: current.rainProbability },
      {
        time: '18:00',
        temp: current.temp - 2,
        icon: current.icon,
        pop: hasPrecipitation
          ? Math.min(100, current.rainProbability + 5)
          : current.rainProbability,
      },
      {
        time: '21:00',
        temp: current.temp - 4,
        icon: laterIcon,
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

  readonly daily = computed(() => {
    const current = this.current();
    const days = ['Hoy', 'Mañana', 'En 2 días', 'En 3 días', 'En 4 días'];

    return days.map((day, index) => ({
      day,
      icon: index < 2 ? current.icon : index === 2 ? 'partly_cloudy_day' : 'sunny',
      min: current.min + Math.min(index, 2),
      max: current.max + (index === 1 ? 1 : 0),
      pop: Math.max(5, current.rainProbability - index * 18),
    }));
  });

  readonly plantImpacts = computed(() => this.current().plants);

  readonly seasonalCareCards: SeasonalCareCard[] = [
    {
      season: 'autumn',
      seasonLabel: 'Otoño',
      icon: 'filter_vintage',
      title: 'Prepará tus plantas para el otoño',
      detail:
        'Revisá cuánta luz recibe cada planta, comprobá el drenaje y empezá a resguardar las especies sensibles al frío. Ajustá el riego según la humedad real del sustrato.',
    },
    {
      season: 'winter',
      seasonLabel: 'Invierno',
      icon: 'ac_unit',
      title: 'Prepará tus plantas para el invierno',
      detail:
        'Alejá las especies sensibles de corrientes frías y vidrios helados, aprovechá la mejor luz disponible y comprobá el sustrato antes de regar.',
    },
    {
      season: 'spring',
      seasonLabel: 'Primavera',
      icon: 'local_florist',
      title: 'Prepará tus plantas para la primavera',
      detail:
        'Revisá raíces y posibles plagas, evaluá si alguna planta necesita trasplante y adaptá gradualmente al exterior las especies sensibles cuando haya pasado el riesgo de heladas.',
    },
    {
      season: 'summer',
      seasonLabel: 'Verano',
      icon: 'sunny',
      title: 'Prepará tus plantas para el verano',
      detail:
        'Protegé las especies sensibles del sol intenso del mediodía, revisá el sustrato con mayor frecuencia y, si necesitan agua, preferí las horas más frescas.',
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
    return `rotate(${(rotations[direction] ?? 0) + 180}deg)`;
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

  selectScenario(scenario: WeatherScenario): void {
    this.current.set(scenario);
  }

  private createScenario(scenario: WeatherScenario): WeatherScenario {
    return scenario;
  }

  private plants(status: DemoPlantImpact['status'], action: string): DemoPlantImpact[] {
    return [
      this.plant('Albahaca', 'Exterior', status, action),
      this.plant('Monstera', 'Interior', status, action),
      this.plant('Suculenta', 'Semicubierto', status, action),
    ];
  }

  private plant(
    name: string,
    environment: DemoPlantImpact['environment'],
    status: DemoPlantImpact['status'],
    action: string,
  ): DemoPlantImpact {
    const tone = status === 'Crítico' ? 'danger' : status === 'Atención' ? 'warning' : 'ok';
    return { name, environment, status, tone, action };
  }
}
