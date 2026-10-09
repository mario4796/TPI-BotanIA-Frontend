import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

interface PrivacySection {
  title: string;
  paragraphs?: string[];
  listItems?: { strongText: string; normalText: string }[];
  footerNote?: string;
  customHtml?: boolean;
}

@Component({
  selector: 'app-privacy-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './privacy-modal.html',
  styleUrl: './privacy-modal.css'
})
export class PrivacyModalComponent {
  readonly isOpen = input.required<boolean>();
  readonly readOnlyMode = input<boolean>(false); // Si es true, oculta la exigencia de aceptación
  readonly accepted = output<void>(); 
  readonly close = output<void>();

  readonly hasScrolledToBottom = signal(false);
  readonly lastUpdated = 'Octubre de 2026';

  onScroll(event: Event): void {
    const element = event.target as HTMLElement;
    const atBottom = element.scrollHeight - element.scrollTop <= element.clientHeight + 10;
    if (atBottom) {
      this.hasScrolledToBottom.set(true);
    }
  }

  onAccept(): void {
    if (this.hasScrolledToBottom() || this.readOnlyMode()) {
      this.accepted.emit();
      this.close.emit();
    }
  }

  onClose(): void {
    this.close.emit();
  }

  readonly sections: PrivacySection[] = [
    {
      title: '1. Introducción',
      paragraphs: [
        'Esta Política de Privacidad describe el tratamiento de los datos personales en BotanIA, una plataforma orientada al cuidado de plantas domésticas y huertas pequeñas.',
        'El objetivo de este documento es brindar información sobre los datos que pueden tratarse al utilizar la plataforma, sus finalidades, los posibles destinatarios y los derechos de las personas usuarias.',
        'BotanIA se encuentra en etapa de desarrollo académico. Algunas funcionalidades mencionadas en este documento podrían no estar disponibles en la versión actual.'
      ]
    },
    {
      title: '2. Responsable del tratamiento',
      paragraphs: ['El responsable del tratamiento de los datos personales será identificado a continuación:'],
      listItems: [{ strongText: 'Correo electrónico de contacto:', normalText: '[Pendiente de definir].' }],
      footerNote: 'Estos datos deberán completarse antes de poner la plataforma a disposición del público, según corresponda.'
    },
    {
      title: '3. Datos que podrían recopilarse',
      paragraphs: ['Según las funcionalidades implementadas y utilizadas, BotanIA podría tratar las siguientes categorías de datos:'],
      listItems: [
        { strongText: 'Datos de cuenta:', normalText: 'información necesaria para registrar y administrar una cuenta, como nombre, correo electrónico y credenciales de acceso.' },
        { strongText: 'Información de plantas:', normalText: 'nombres, especies, fotografías, observaciones, fechas y registros relacionados con su cuidado.' },
        { strongText: 'Ubicación:', normalText: 'información de ubicación aproximada o precisa, únicamente si la funcionalidad correspondiente está implementada y se recopilan esos datos.' },
        { strongText: 'Consultas e imágenes:', normalText: 'fotografías y datos proporcionados voluntariamente para utilizar funciones de identificación o diagnóstico orientativo.' },
        { strongText: 'Datos técnicos:', normalText: 'información técnica necesaria para el funcionamiento, mantenimiento y seguridad de la plataforma, si se recopila.' },
        { strongText: 'Datos de dispositivos IoT:', normalText: 'en caso de incorporarse estas funcionalidades, podrían tratarse identificadores de dispositivos, mediciones de sensores y datos vinculados a una cuenta.' }
      ],
      footerNote: 'No todas estas categorías necesariamente se recopilan en la versión actual. El tratamiento efectivo dependerá de las funcionalidades implementadas.'
    },
    {
      title: '4. Finalidades del tratamiento',
      paragraphs: ['Los datos que efectivamente se recopilen podrán utilizarse para las siguientes finalidades, según corresponda:'],
      listItems: [
        { strongText: '', normalText: 'Crear y administrar cuentas de usuario.' },
        { strongText: '', normalText: 'Guardar y organizar información sobre las plantas.' },
        { strongText: '', normalText: 'Permitir el registro de observaciones e historial de cuidado.' },
        { strongText: '', normalText: 'Procesar consultas de identificación y orientación sobre plantas.' },
        { strongText: '', normalText: 'Mostrar información meteorológica relacionada con el cuidado.' },
        { strongText: '', normalText: 'Facilitar la búsqueda de viveros u otros establecimientos, si esta función está disponible.' },
        { strongText: '', normalText: 'Incorporar y administrar futuras funcionalidades vinculadas a dispositivos IoT, si se desarrollan.' },
        { strongText: '', normalText: 'Proteger la seguridad y el funcionamiento del sistema.' }
      ],
      footerNote: 'Los datos no deberán utilizarse para finalidades incompatibles con aquellas informadas a las personas usuarias.'
    },
    {
      title: '5. Fotografías y funciones de inteligencia artificial',
      paragraphs: [
        'BotanIA contempla funcionalidades de identificación y orientación sobre plantas mediante fotografías y herramientas de inteligencia artificial.',
        'Si estas funciones se encuentran disponibles, las imágenes y la información ingresada podrán procesarse para generar resultados relacionados con la planta consultada.',
        'La modalidad de procesamiento, los proveedores involucrados y los plazos de conservación de las imágenes deberán especificarse de acuerdo con la implementación efectiva.',
        'Se recomienda evitar incluir rostros, documentos, direcciones u otros datos personales innecesarios en las fotografías.'
      ]
    },
    {
      title: '6. Ubicación e información meteorológica',
      paragraphs: [
        'Si se implementan funciones de información meteorológica o búsqueda de establecimientos cercanos, podrían utilizarse datos de ubicación proporcionados por la persona usuaria o seleccionados manualmente.',
        'La plataforma contempla la posible integración con servicios externos, como OpenWeather para información meteorológica y servicios de mapas para la búsqueda de establecimientos.',
        'Cuando intervengan servicios externos, el tratamiento de información por parte de esos proveedores estará sujeto también a sus propias políticas y condiciones.'
      ]
    },
    {
      title: '7. Dispositivos IoT y funciones de riego futuras',
      paragraphs: [
        'BotanIA contempla evaluar, en futuras etapas, la incorporación de dispositivos IoT para el monitoreo de plantas y la gestión del riego.',
        'La modalidad de funcionamiento todavía no está definida. Podría contemplar alternativas de riego manual, automático o ambas.',
        'Si se incorporan estas funciones, podrían tratarse datos como identificadores de dispositivos, mediciones de sensores, estado de conexión y registros relacionados con su uso.'
      ]
    },
    {
      title: '8. Servicios de terceros y destinatarios',
      paragraphs: [
        'Para ofrecer determinadas funcionalidades, BotanIA podría utilizar servicios de terceros, por ejemplo, proveedores de alojamiento, bases de datos, información meteorológica, mapas o inteligencia artificial.',
        'Los proveedores concretos, los datos que podrían recibir y las condiciones de su intervención deberán determinarse de acuerdo con la arquitectura finalmente implementada.'
      ]
    },
    {
      title: '9. Conservación y eliminación de datos',
      paragraphs: [
        'Los datos se conservarán durante el tiempo necesario para cumplir las finalidades informadas y atender las obligaciones que pudieran resultar aplicables.',
        'Cuando corresponda, las personas usuarias podrán solicitar la eliminación de sus datos mediante los canales de contacto habilitados.'
      ]
    },
    {
      title: '10. Seguridad y confidencialidad',
      paragraphs: [
        'Se deberán adoptar medidas técnicas y organizativas razonables para proteger la información frente a accesos no autorizados, pérdida, alteración, divulgación o destrucción.',
        'Ningún sistema puede garantizar seguridad absoluta. Por ello, es importante mantener medidas de prevención y revisar periódicamente la seguridad de la plataforma.'
      ]
    },
    {
      title: '11. Derechos de las personas usuarias',
      paragraphs: [
        'De acuerdo con la normativa aplicable, las personas titulares de datos personales pueden ejercer los derechos que les correspondan, entre ellos solicitar acceso a sus datos y, cuando proceda, su rectificación, actualización o supresión.'
      ],
      customHtml: true
    },
    {
      title: '12. Datos de menores de edad',
      paragraphs: [
        'La plataforma no está diseñada específicamente para menores de edad. Si se decide permitir su uso, deberán evaluarse las medidas y condiciones necesarias para el tratamiento adecuado de sus datos.'
      ]
    },
    {
      title: '13. Cambios en esta política',
      paragraphs: [
        'Esta Política de Privacidad podrá actualizarse cuando cambien las funcionalidades, las tecnologías utilizadas o las prácticas de tratamiento de datos de BotanIA.',
        'La versión vigente indicará la fecha de última actualización.'
      ]
    },
    {
      title: '14. Contacto',
      paragraphs: ['Para realizar consultas relacionadas con esta Política de Privacidad o con el tratamiento de datos personales, se podrá contactar al responsable mediante:'],
      listItems: [{ strongText: 'Correo electrónico:', normalText: '[Pendiente de definir].' }]
    }
  ];
}