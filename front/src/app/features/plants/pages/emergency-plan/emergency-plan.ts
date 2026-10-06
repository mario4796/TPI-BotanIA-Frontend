import { Component, signal, viewChild } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { MessageModule } from '@openng/optimus-ui/message';
import { PhotoReevaluation } from '../../components/photo-reevaluation/photo-reevaluation';
import {
  RescueStep,
  RescueStepCard,
} from '../../components/rescue-step-card/rescue-step-card';

@Component({
  selector: 'app-emergency-plan',
  imports: [ButtonModule, MessageModule, RescueStepCard, PhotoReevaluation],
  templateUrl: './emergency-plan.html',
  styleUrl: './emergency-plan.css',
})
export class EmergencyPlan {
  private readonly reevaluation = viewChild(PhotoReevaluation);

  readonly alertsOn = signal(false);
  readonly plant = {
    name: 'Jazmín Chino',
    scientificName: 'Jasminum polyanthum',
    photo: '/plants/jazmin-chino.jpg',
    status: 'Crítico',
    diagnosis: 'Falta de agua aguda + sol excesivo',
    recovery: 85,
    humidity: 12,
    humidityIdeal: '50–65%',
    lightNote: 'Exceso de sol',
    lightNoteDesc: 'Ubicación directa dañina',
    foliar: 'Marchita',
    foliarNote: 'Flores y hojas secas',
  };

  readonly steps: RescueStep[] = [
    {
      id: 'inmersion',
      number: '1',
      category: 'URGENTE',
      tone: 'urgent',
      icon: 'water_full',
      title: 'Inmersión de emergencia',
      body: [
        { text: 'Sumergí la maceta entera en un recipiente con agua tibia durante ' },
        { text: '15 minutos', emph: true },
        { text: ' para rehidratar el cepellón seco desde la raíz.' },
      ],
      tip: 'Dejá escurrir el exceso antes de volver a apoyarla.',
    },
    {
      id: 'reubicacion',
      number: '2',
      category: 'AMBIENTE',
      tone: 'neutral',
      icon: 'partly_cloudy_day',
      title: 'Reubicación a sombra luminosa',
      body: [
        { text: 'Alejá la planta del ' },
        { text: 'sol directo de la ventana', emph: true },
        { text: '. Colocala en un rincón con mucha claridad difusa para frenar la pérdida de agua.' },
      ],
      tip: 'Evitá corrientes de aire caliente o calefacción.',
    },
    {
      id: 'poda',
      number: '3',
      category: 'PODA',
      tone: 'neutral',
      icon: 'content_cut',
      title: 'Poda de flores y hojas secas',
      body: [
        { text: 'Cortá con tijera limpia las flores marchitas y hojas totalmente quebradizas para que el jazmín ' },
        { text: 'no gaste savia inútilmente', emph: true },
        { text: '.' },
      ],
      tip: 'Dejá los brotes verdes aunque estén blandos.',
    },
    {
      id: 'pulverizacion',
      number: '4',
      category: 'CUIDADO',
      tone: 'care',
      icon: 'eco',
      title: 'Pulverización foliar ligera',
      body: [
        { text: 'Rociá una neblina fina de agua declorada sobre el follaje cada ' },
        { text: '12 horas', emph: true },
        { text: ' para restablecer la turgencia y humedad ambiental.' },
      ],
      tip: 'Hacelo al amanecer o al atardecer.',
    },
  ];

  toggleAlerts(): void {
    this.alertsOn.update((value) => !value);
  }

  scheduleReevaluation(): void {
    this.reevaluation()?.scheduleReminder();
    document.getElementById('reevaluacion')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
