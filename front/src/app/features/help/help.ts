import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQCategory {
  title: string;
  icon: string; // Nombre del icono de Material Symbols
  description: string;
  items: FAQItem[];
}

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './help.html',
  styleUrl: './help.css',
})
export class Help {
  readonly openIndex = signal<string | null>(null);

  toggleFAQ(categoryIndex: number, itemIndex: number): void {
    const key = `${categoryIndex}-${itemIndex}`;
    if (this.openIndex() === key) {
      this.openIndex.set(null); // Si ya estaba abierta, la cerramos
    } else {
      this.openIndex.set(key); // Si no, abrimos esta
    }
  }

  isQueryOpen(categoryIndex: number, itemIndex: number): boolean {
    return this.openIndex() === `${categoryIndex}-${itemIndex}`;
  }
  readonly categories: FAQCategory[] = [
    {
      title: 'Primeros pasos',
      icon: 'potted_plant',
      description: 'Creación de cuenta, registro y gestión inicial de tus plantas.',
      items: [
        {
          question: '¿Qué es BotanIA?',
          answer: 'BotanIA es una plataforma diseñada para ayudar a las personas a cuidar sus plantas domésticas y huertas pequeñas. Permite organizar información sobre las plantas y ofrece herramientas de consulta y orientación para facilitar su cuidado.'
        },
        {
          question: '¿Cómo puedo crear una cuenta?',
          answer: 'Para comenzar a utilizar las funciones que requieren una cuenta, ingresá a la sección de registro y completá los datos solicitados. Una vez creada la cuenta, podrás iniciar sesión para acceder a las funcionalidades disponibles.'
        },
        {
          question: '¿Cómo puedo registrar una planta?',
          answer: 'Ingresá a la sección destinada a tus plantas y utilizá la opción para agregar una nueva. Completá la información solicitada, como su nombre, especie o los datos de cuidado que permita registrar la plataforma.'
        },
        {
          question: '¿Puedo consultar la información de mis plantas posteriormente?',
          answer: 'Sí. La plataforma está pensada para organizar la información de tus plantas y facilitar su consulta posterior. Las opciones disponibles dependerán de los datos y las funcionalidades que hayas incorporado.'
        },
        {
          question: '¿Puedo modificar la información de una planta que ya registré?',
          answer: 'Si, la plataforma ofrece la opción de editar una planta, ingresá a su ficha y utilizá la función de edición para actualizar los datos disponibles. Revisá los cambios antes de guardarlos para mantener la información organizada.'
        },
        {
          question: '¿Para qué sirve el historial de cuidados de una planta?',
          answer: 'El historial permite llevar un registro de las observaciones y los cuidados realizados, según las funciones disponibles en BotanIA. Puede ayudarte a recordar cambios, comparar el estado de una planta a lo largo del tiempo y organizar mejor su mantenimiento.'
        }
      ]
    },
    {
      title: 'Identificación y cuidado',
      icon: 'psychology',
      description: 'Fotos, inteligencia artificial, requerimientos de agua y riego.',
      items: [
        {
          question: '¿Cómo puedo identificar una planta con una fotografía?',
          answer: 'Si la función de identificación mediante inteligencia artificial está disponible, ingresá a la herramienta correspondiente y seleccioná o tomá una fotografía de la planta. Luego, seguí las indicaciones de la plataforma para obtener un resultado orientativo.'
        },
        {
          question: '¿Los resultados de la inteligencia artificial son siempre correctos?',
          answer: 'No. Los resultados son orientativos y pueden contener errores. La calidad de la fotografía, la iluminación y las características visibles de la planta pueden influir en la respuesta. Si tenés dudas sobre una enfermedad o plaga, contrastá la información con una fuente especializada.'
        },
        {
          question: '¿Cómo puedo saber cuánta agua necesita mi planta?',
          answer: 'Las necesidades de agua varían según la especie, el tamaño de la planta, el tipo de sustrato, la temperatura y las condiciones ambientales. Utilizá la información disponible en BotanIA como orientación y verificá la humedad del sustrato antes de regar.'
        },
        {
          question: '¿BotanIA riega las plantas automáticamente?',
          answer: 'No. Por el momento, el riego es manual: la persona usuaria debe encargarse de regar sus plantas. Las posibles funciones de automatización mediante dispositivos IoT se consideran una alternativa futura y no forman parte de las funcionalidades actuales.'
        },
        {
          question: '¿Qué tipo de fotografía debería subir para identificar una planta?',
          answer: 'Intentá tomar una fotografía nítida, con buena iluminación y en la que se vean claramente las hojas y otras características de la planta. Evitá imágenes borrosas o demasiado oscuras. Una fotografía de buena calidad puede ayudar a obtener una identificación más precisa, aunque el resultado no está garantizado.'
        },
        {
          question: '¿Qué hago si la identificación de mi planta parece incorrecta?',
          answer: 'Podés intentar nuevamente con una fotografía más clara y desde otro ángulo. Si el resultado sigue sin coincidir con tu planta, no lo tomes como una identificación definitiva y contrastá la información con una fuente especializada.'
        },
        {
          question: '¿Cada cuánto debo regar mis plantas?',
          answer: 'No existe una frecuencia de riego única para todas las plantas. Depende de la especie, el sustrato, el tamaño de la maceta, la temperatura y la exposición a la luz. Antes de regar, verificá la humedad del sustrato y consultá las recomendaciones específicas para tu planta, si están disponibles en BotanIA.'
        }
      ]
    },
    {
      title: 'Clima y viveros',
      icon: 'partly_cloudy_day',
      description: 'Información meteorológica y ubicación de establecimientos cercanos.',
      items: [
        {
          question: '¿Puedo consultar información meteorológica desde BotanIA?',
          answer: 'Si la función meteorológica está habilitada, podrás consultar la información disponible para la ubicación seleccionada. Estos datos pueden servir como referencia para organizar el cuidado de tus plantas, pero no reemplazan la evaluación de sus necesidades particulares.'
        },
        {
          question: '¿Puedo encontrar viveros cercanos?',
          answer: 'Si la función de búsqueda de viveros está disponible, podrás utilizarla para localizar establecimientos y consultar la información que proporcione el servicio integrado. La disponibilidad de resultados dependerá de la ubicación y de los datos ofrecidos por dicho servicio.'
        }
      ]
    },
    {
      title: 'Problemas frecuentes',
      icon: 'support_agent',
      description: 'Soluciones a errores de acceso, subida de imágenes y consultas.',
      items: [
        {
          question: '¿Qué hago si no puedo iniciar sesión?',
          answer: 'Verificá que hayas ingresado correctamente tu correo electrónico y contraseña. Si el problema continúa, comprobá que tu cuenta esté registrada y utilizá las opciones de recuperación disponibles, si están implementadas.'
        },
        {
          question: '¿Qué hago si no puedo cargar una fotografía?',
          answer: 'Verificá que el archivo sea compatible con los formatos admitidos y que tenga un tamaño permitido. También podés comprobar tu conexión a Internet e intentar nuevamente.'
        },
        {
          question: '¿Por qué no aparecen resultados en una consulta?',
          answer: 'Puede deberse a un problema de conexión, a una interrupción temporal del servicio o a que la información ingresada no sea suficiente. Revisá los datos e intentá nuevamente más tarde.'
        },
        {
          question: '¿Qué hago si una función no está disponible?',
          answer: 'Algunas herramientas pueden no estar disponibles temporalmente o formar parte de futuras versiones de BotanIA. Consultá las indicaciones de la plataforma y, si el problema persiste, comunicate con el equipo responsable.'
        },
        {
          question: '¿Qué hago si la página no carga correctamente?',
          answer: 'Comprobá tu conexión a Internet y volvé a cargar la página. Si el problema continúa, intentá acceder nuevamente después de unos minutos. Si persiste, informá el inconveniente mediante el canal de contacto disponible.'
        },
        {
          question: '¿Qué hago si olvidé mi contraseña?',
          answer: 'Si BotanIA cuenta con una función de recuperación de contraseña, utilizala siguiendo las instrucciones indicadas. Si esa función no está disponible, contactá al equipo responsable para consultar las alternativas de recuperación de tu cuenta.'
        }
      ]
    },
    {
      title: 'Cuenta y privacidad',
      icon: 'shield_lock',
      description: 'Tratamiento de datos personales, términos y canales de contacto.',
      items: [
        {
          question: '¿Qué ocurre con la información que guardo en BotanIA?',
          answer: 'La información se trata de acuerdo con las funcionalidades disponibles y la Política de Privacidad de la plataforma. Te recomendamos consultar ese documento para conocer qué datos se utilizan, con qué finalidad y qué derechos podés ejercer.'
        },
        {
          question: '¿Dónde puedo consultar los Términos y Condiciones y la Política de Privacidad?',
          answer: 'Podés acceder a ambos documentos desde los enlaces correspondientes en el pie de página de la aplicación. Allí se detallan las condiciones de uso y la información relacionada con el tratamiento de datos personales.'
        },
        {
          question: '¿Cómo puedo realizar una consulta o informar un problema?',
          answer: 'Podés utilizar el canal de contacto que BotanIA habilite para recibir consultas o reportes de errores. Si todavía no existe un canal de contacto definido, esta información deberá incorporarse cuando el equipo lo establezca.'
        }
      ]
    }
  ];
}