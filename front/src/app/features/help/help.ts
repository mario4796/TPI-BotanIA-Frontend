import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQCategory {
  title: string;
  tone: 'green' | 'sky' | 'beige' | 'violet' | 'terracotta';
  illustration: string;
  description: string;
  items: FAQItem[];
}

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './help.html',
  styleUrl: './help.css',
})
export class Help {
  // Estado reactivo con Signals
  readonly searchText = signal('');
  readonly selectedCategoryIndex = signal<number | null>(null);
  readonly openAccordionIndex = signal<number | null>(null);

  readonly categories: FAQCategory[] = [
    {
      title: 'Primeros pasos',
      tone: 'green',
      illustration: '/illustrations/help/getting-started.svg',
      description: 'Creación de cuenta, registro y gestión inicial de tus plantas.',
      items: [
        {
          question: '¿Qué es BotanIA?',
          answer:
            'BotanIA es una plataforma diseñada para ayudar a las personas a cuidar sus plantas domésticas y huertas pequeñas. Permite organizar información sobre las plantas y ofrece herramientas de consulta y orientación para facilitar su cuidado.',
        },
        {
          question: '¿Cómo puedo crear una cuenta?',
          answer:
            'Para comenzar a utilizar las funciones que requieren una cuenta, ingresá a la sección de registro y completá los datos solicitados. Una vez creada la cuenta, podrás iniciar sesión para acceder a las funcionalidades disponibles.',
        },
        {
          question: '¿Cómo puedo registrar una planta?',
          answer:
            'Ingresá a la sección destinada a tus plantas y utilizá la opción para agregar una nueva. Completá la información solicitada, como su nombre, especie o los datos de cuidado que permita registrar la plataforma.',
        },
        {
          question: '¿Puedo consultar la información de mis plantas posteriormente?',
          answer:
            'Sí. La plataforma está pensada para organizar la información de tus plantas y facilitar su consulta posterior. Las opciones disponibles dependerán de los datos y las funcionalidades que hayas incorporado.',
        },
        {
          question: '¿Puedo modificar la información de una planta que ya registré?',
          answer:
            'Sí, la plataforma ofrece la opción de editar una planta. Ingresá a su ficha y utilizá la función de edición para actualizar los datos disponibles.',
        },
        {
          question: '¿Para qué sirve el historial de cuidados de una planta?',
          answer:
            'El historial permite llevar un registro de las observaciones y los cuidados realizados, ayudando a recordar cambios y comparar el estado de la planta.',
        },
      ],
    },
    {
      title: 'Identificación y cuidado',
      tone: 'sky',
      illustration: '/illustrations/help/identification-care.svg',
      description: 'Fotos, inteligencia artificial, requerimientos de agua y riego.',
      items: [
        {
          question: '¿Cómo puedo identificar una planta con una fotografía?',
          answer:
            'Si la función de identificación mediante inteligencia artificial está disponible, ingresá a la herramienta correspondiente y seleccioná o tomá una fotografía de la planta.',
        },
        {
          question: '¿Los resultados de la inteligencia artificial son siempre correctos?',
          answer:
            'No. Los resultados son orientativos y pueden contener errores debidos a la iluminación o la calidad de la imagen.',
        },
        {
          question: '¿Cómo puedo saber cuánta agua necesita mi planta?',
          answer:
            'Las necesidades varían según la especie, el tamaño, el sustrato y las condiciones ambientales. Verificá la humedad antes de regar.',
        },
        {
          question: '¿BotanIA riega las plantas automáticamente?',
          answer:
            'No. Por el momento, el riego es manual. Las funciones de automatización por IoT son una alternativa futura.',
        },
      ],
    },
    {
      title: 'Clima y viveros',
      tone: 'beige',
      illustration: '/illustrations/help/weather-nurseries.svg',
      description: 'Información meteorológica y ubicación de establecimientos cercanos.',
      items: [
        {
          question: '¿Puedo consultar información meteorológica desde BotanIA?',
          answer:
            'Sí, si la función meteorológica está habilitada, podrás consultar datos para la ubicación seleccionada.',
        },
        {
          question: '¿Puedo encontrar viveros cercanos?',
          answer:
            'Podrás utilizarlos para localizar establecimientos según la disponibilidad del servicio integrado.',
        },
      ],
    },
    {
      title: 'Problemas frecuentes',
      tone: 'violet',
      illustration: '/illustrations/help/common-problems.svg',
      description: 'Soluciones a errores de acceso, subida de imágenes y consultas.',
      items: [
        {
          question: '¿Qué hago si no puedo iniciar sesión?',
          answer:
            'Verificá que tus credenciales sean correctas y utilizá las opciones de recuperación si las hay.',
        },
        {
          question: '¿Qué hago si no puedo cargar una fotografía?',
          answer:
            'Comprobá que el formato y tamaño del archivo sean compatibles y revisá tu conexión a Internet.',
        },
      ],
    },
    {
      title: 'Cuenta y privacidad',
      tone: 'terracotta',
      illustration: '/illustrations/help/account-privacy.svg',
      description: 'Tratamiento de datos personales, términos y canales de contacto.',
      items: [
        {
          question: '¿Qué ocurre con la información que guardo en BotanIA?',
          answer: 'Se trata conforme a la Política de Privacidad de la plataforma.',
        },
        {
          question: '¿Dónde puedo consultar los Términos y Condiciones?',
          answer:
            'Podés acceder desde los enlaces correspondientes en el pie de página o mediante el modal institucional.',
        },
      ],
    },
  ];

  // Búsqueda inteligente filtrada
  readonly filteredCategories = computed(() => {
    const query = this.searchText().toLowerCase().trim();
    if (!query) return this.categories;

    return this.categories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter(
          (item) =>
            item.question.toLowerCase().includes(query) ||
            item.answer.toLowerCase().includes(query),
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  });

  selectCategory(index: number): void {
    this.selectedCategoryIndex.set(index);
    this.openAccordionIndex.set(null);
  }

  clearSelection(): void {
    this.selectedCategoryIndex.set(null);
    this.searchText.set('');
    this.openAccordionIndex.set(null);
  }

  toggleAccordion(index: number): void {
    this.openAccordionIndex.update((current) => (current === index ? null : index));
  }
}
