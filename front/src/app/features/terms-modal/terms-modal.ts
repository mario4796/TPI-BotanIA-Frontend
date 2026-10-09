import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

interface TermsSection {
  title: string;
  paragraphs?: string[];
  listItems?: string[];
}

@Component({
  selector: 'app-terms-modal',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './terms-modal.html',
  styleUrl: './terms-modal.css'
})
export class TermsModalComponent {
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

  readonly sections: TermsSection[] = [
    {
      title: '1. Identificación del Proyecto y Titularidad',
      paragraphs: [
        'BotanIA es una plataforma web desarrollada en el marco del Trabajo Práctico Integrador (TPI) de la Tecnicatura en Desarrollo de Aplicaciones Web de la Universidad Nacional de La Matanza (UNLaM), Departamento de Ingeniería e Investigaciones Tecnológicas.',
        'El proyecto tiene una finalidad académica y busca facilitar el cuidado de plantas domésticas mediante herramientas digitales, información climática e inteligencia artificial. La participación en el proyecto académico no implica, por sí sola, que la Universidad sea titular comercial de la plataforma.',
        'Contacto: [Pendiente de definir].'
      ]
    },
    {
      title: '2. Descripción del Servicio y Requisitos',
      paragraphs: [
        'BotanIA permite registrar plantas, crear fichas individuales, guardar un historial de cuidados y consultar recomendaciones orientativas para mejorar su mantenimiento.',
        'Según las funcionalidades disponibles, la plataforma puede incluir identificación de especies mediante fotografías, recomendaciones basadas en información meteorológica, búsqueda de viveros cercanos y vinculación opcional de dispositivos IoT, como placas ESP32 y sensores de humedad.',
        'Las funcionalidades pueden variar según la versión y la etapa de desarrollo del proyecto. Las características que todavía no estén implementadas no se consideran servicios disponibles.',
        'El uso de las funcionalidades que requieran una cuenta estará sujeto al proceso de registro correspondiente. Los usuarios deberán proporcionar información correcta y utilizar la plataforma de manera responsable.'
      ]
    },
    {
      title: '3. Reglas de Uso y Conducta',
      paragraphs: [
        'El usuario se compromete a utilizar BotanIA de forma lícita, responsable y conforme a la finalidad de la plataforma.',
        'Queda prohibido:'
      ],
      listItems: [
        'Intentar vulnerar la seguridad de la plataforma, acceder sin autorización a cuentas o sistemas, o realizar ataques de denegación de servicio (DoS).',
        'Introducir código malicioso o interferir en el funcionamiento de los servidores y dispositivos conectados.',
        'Manipular las comunicaciones MQTT o los dispositivos IoT con el propósito de comprometer su funcionamiento.',
        'Suplantar la identidad de otras personas o utilizar cuentas ajenas sin autorización.',
        'Cargar fotografías o contenidos que vulneren derechos de terceros.'
      ]
    },
    {
      title: '4. Propiedad Intelectual',
      paragraphs: [
        'Los derechos sobre el código fuente, el diseño, los textos, las interfaces, los elementos gráficos y la marca BotanIA corresponderán a sus respectivos titulares de acuerdo con la autoría, los acuerdos aplicables y la legislación vigente.',
        'El acceso a la plataforma no concede al usuario derechos de propiedad sobre el software ni autorización para reproducir, distribuir, modificar o explotar comercialmente sus componentes, salvo autorización expresa o licencia aplicable.',
        'Los componentes, bibliotecas, modelos de inteligencia artificial y servicios de terceros se encuentran sujetos a sus respectivas licencias y condiciones.',
        'El uso de nombres, marcas y logotipos institucionales deberá respetar los derechos de sus titulares y las autorizaciones correspondientes.'
      ]
    },
    {
      title: '5. Inteligencia Artificial y Recomendaciones',
      paragraphs: [
        'Las identificaciones de especies, interpretaciones visuales y recomendaciones generadas mediante inteligencia artificial tienen carácter orientativo.',
        'Los resultados pueden ser incompletos, inexactos o erróneos debido a la calidad de las fotografías, la información disponible y las limitaciones de los modelos utilizados.',
        'Las recomendaciones no garantizan la recuperación, supervivencia ni desarrollo adecuado de una planta. El usuario deberá evaluar las condiciones reales de cada ejemplar antes de aplicar las sugerencias.',
        'Se recomienda considerar factores como el drenaje, el tipo de sustrato, la exposición solar, la humedad y las características particulares de cada planta.'
      ]
    },
    {
      title: '6. Información Climática y Servicios Externos',
      paragraphs: [
        'BotanIA puede utilizar servicios externos, como OpenWeather, para consultar información meteorológica y generar recomendaciones relacionadas con el cuidado de las plantas.',
        'Los datos y pronósticos dependen de proveedores externos y pueden presentar demoras, diferencias o errores. Su disponibilidad también puede verse afectada por interrupciones o cambios realizados por dichos proveedores.',
        'La información climática debe interpretarse como una referencia complementaria y no como una garantía de las condiciones reales del entorno de cada planta.'
      ]
    },
    {
      title: '7. Dispositivos IoT y Activación Manual del Riego',
      paragraphs: [
        'Las funcionalidades IoT pueden permitir consultar mediciones de sensores de humedad y, cuando estén implementadas, activar manualmente mecanismos de riego.',
        'Las mediciones de los sensores pueden variar según su calibración, instalación, ubicación y estado. Las fallas de conectividad, alimentación eléctrica o hardware también pueden afectar su funcionamiento.',
        'Antes de activar un mecanismo de riego, el usuario deberá verificar las condiciones de la instalación, la disponibilidad de agua y la seguridad del entorno. También deberá controlar que la activación no provoque inundaciones, filtraciones o daños materiales.',
        'BotanIA no debe considerarse un sistema de seguridad física ni un mecanismo infalible de control del agua. Las funcionalidades descritas no garantizan resultados específicos en el cuidado de las plantas.',
        'Esta sección no excluye responsabilidades que legalmente correspondan por daños o incumplimientos.'
      ]
    },
    {
      title: '8. Fotografías y Contenidos del Usuario',
      paragraphs: [
        'El usuario conserva los derechos que le correspondan sobre las fotografías, observaciones y demás contenidos propios que incorpore a BotanIA.',
        'Al cargar contenidos, el usuario autoriza su utilización en la medida necesaria para prestar las funcionalidades solicitadas, como almacenar fotografías, mostrarlas en las fichas de plantas y procesarlas para generar resultados de identificación o recomendaciones.',
        'El usuario declara contar con los derechos o permisos necesarios para cargar dichos contenidos y se compromete a no vulnerar derechos de terceros.',
        'La conservación, eliminación y eventual utilización de estos contenidos se regirán por la Política de Privacidad y la normativa aplicable.'
      ]
    },
    {
      title: '9. Disponibilidad y Limitación de Responsabilidad',
      paragraphs: [
        'BotanIA se encuentra en una etapa de desarrollo académico y puede estar sujeta a pruebas, actualizaciones, mantenimiento e interrupciones temporales.',
        'El funcionamiento puede verse afectado por errores de software, problemas de conectividad, fallas de dispositivos físicos o interrupciones de servicios externos.',
        'En la medida permitida por la legislación aplicable, el usuario reconoce los riesgos técnicos propios del uso de una plataforma digital y deberá verificar las recomendaciones antes de realizar acciones que puedan afectar sus plantas o sus bienes.',
        'Ninguna disposición de estos términos excluye ni limita responsabilidades que no puedan excluirse legalmente, incluidos los derechos irrenunciables de los consumidores cuando correspondan.'
      ]
    },
    {
      title: '10. Privacidad y Datos Personales',
      paragraphs: [
        'BotanIA puede tratar datos relacionados con las cuentas de los usuarios, fotografías de plantas, información de ubicación, historiales de cuidados e identificadores o mediciones de dispositivos IoT.',
        'El tratamiento de datos personales deberá ajustarse a la legislación aplicable y a la Política de Privacidad de la plataforma, que deberá informar las finalidades del tratamiento, los proveedores involucrados, las medidas de protección y los derechos de los usuarios.',
        'Estos Términos y Condiciones no sustituyen la Política de Privacidad ni la información que deba proporcionarse conforme a la normativa de protección de datos personales.'
      ]
    },
    {
      title: '11. Suspensión y Baja de Cuentas',
      paragraphs: [
        'El usuario podrá solicitar la baja de su cuenta mediante el mecanismo habilitado en la plataforma o el canal de contacto que se establezca.',
        'BotanIA podrá restringir o suspender cuentas cuando existan motivos razonables relacionados con la seguridad, el uso ilícito o el incumplimiento de estas condiciones.',
        'Siempre que corresponda, se informarán los motivos de la medida y los mecanismos disponibles para solicitar su revisión.',
        'La baja de una cuenta no implica necesariamente la eliminación inmediata de toda la información relacionada con ella. La conservación y eliminación de los datos deberán ajustarse a la Política de Privacidad y a las obligaciones legales aplicables.'
      ]
    },
    {
      title: '12. Modificaciones de los Términos y Condiciones',
      paragraphs: [
        'Estos Términos y Condiciones podrán actualizarse cuando existan cambios en las funcionalidades, necesidades técnicas, medidas de seguridad o normativa aplicable.',
        'La versión vigente estará disponible en esta sección e indicará la fecha de última actualización.',
        'Cuando una modificación sea sustancial o la normativa así lo requiera, se adoptarán mecanismos de comunicación adecuados y, cuando corresponda, se solicitará una nueva aceptación.'
      ]
    },
    {
      title: '13. Ley Aplicable y Jurisdicción',
      paragraphs: [
        'Estos Términos y Condiciones se interpretarán de conformidad con las leyes de la República Argentina, incluidas las disposiciones aplicables del Código Civil y Comercial de la Nación, la Ley 25.326 de Protección de los Datos Personales y, cuando corresponda, la Ley 24.240 de Defensa del Consumidor.',
        'Las controversias se resolverán ante las autoridades administrativas o los tribunales competentes conforme a las normas de jurisdicción aplicables.',
        'Ninguna disposición de este documento implica una renuncia a los derechos que la legislación reconoce a los usuarios y que no puedan ser válidamente modificados.'
      ]
    },
    {
      title: '14. Contacto',
      paragraphs: [
        'Para consultas relacionadas con BotanIA, estos términos o el funcionamiento de la plataforma, se habilitará un canal de contacto del proyecto.',
        'Correo electrónico: [Pendiente de definir].'
      ]
    }
  ];
}