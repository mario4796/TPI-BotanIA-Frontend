import { Component } from '@angular/core';

interface Product {
  id: string;
  name: string;
  description: string;
  spec1: string;
  spec2: string;
  price: string;
  imageUrl: string;
}

@Component({
  imports: [],
  selector: 'app-store',
  styleUrl: './store.css',
  templateUrl: './store.html',
})
export class Store {
  readonly products: Product[] = [
    {
      id: 'sensor-humedad-v12',
      name: 'Sensor de humedad capacitivo v1.2',
      description: 'Medidor analógico anticorrosivo de humedad en sustrato para proyectos IoT.',
      spec1: 'Compatible con ESP32 y Arduino (3,3 V–5 V DC)',
      spec2: 'Tecnología capacitiva resistente a la corrosión',
      price: '$3.500 ARS',
      imageUrl: '/products/sensor-humedad.jpg',
    },
    {
      id: 'electrovalvula-12v',
      name: 'Válvula solenoide de 12 V para riego',
      description: 'Electroválvula normalmente cerrada para control automático de paso de agua.',
      spec1: 'Rosca de 1/2 pulgada y alimentación de 12 V DC',
      spec2: 'Para jardinería, acuarios y sistemas de riego',
      price: '$8.900 ARS',
      imageUrl: '/products/valvula-solenoide.jpg',
    },
    {
      id: 'panel-solar-5w',
      name: 'Panel solar monocristalino de 5 W',
      description: 'Módulo solar compacto para alimentación autónoma de sensores IoT.',
      spec1: 'Conexión USB tipo C (5,4 V / 6,8 V)',
      spec2: 'Protección IP65 para uso exterior',
      price: '$70.000 ARS',
      imageUrl: '/products/panel-solar.jpg',
    },
    {
      id: 'lampara-cultivo-full-spectrum',
      name: 'Lámpara LED de cultivo full spectrum de 50 W',
      description: 'Chip LED de espectro completo para fotosíntesis con conexión directa a 220 V.',
      spec1: 'Alimentación directa de 220 V AC con driver integrado',
      spec2: 'Espectro completo para crecimiento y floración',
      price: '$10.000 ARS',
      imageUrl: '/products/lampara-led.jpg',
    },
    {
      id: 'kit-maceta-inteligente',
      name: 'Kit de maceta con autoriego inteligente IoT',
      description: 'Maceta con depósito de agua, bomba sumergible, sensor e integración ESP32.',
      spec1: 'Incluye maceta, bomba de 5 V, sensor y ESP32',
      spec2: 'Reserva de agua de 1,5 litros',
      price: '$60.000 ARS',
      imageUrl: '/products/kit-botania.jpg',
    },
  ];

  addToCart(product: Product): void {
    console.log('Añadido al carro:', product.name);
  }
}
