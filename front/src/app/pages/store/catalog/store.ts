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
    name: 'Sensor Humedad Capacitivo v1.2',
    description: 'Medidor analógico anticorrosivo de humedad en sustrato para proyectos IoT.',
    spec1: 'Compatibilidad: ESP32 / Arduino (3.3V - 5V DC)',
    spec2: 'Tecnología: Capacitiva resistente a la corrosión',
    price: '$3.500 ARS',
    imageUrl: '/products/sensor-humedad.jpg',
  },
  {
    id: 'electrovalvula-12v',
    name: 'Válvula Solenoide 12V 1/2" para Riego',
    description: 'Electroválvula normalmente cerrada para control automático de paso de agua.',
    spec1: 'Rosca / Conexión: 1/2 Pulgada (12V DC)',
    spec2: 'Uso: Jardinería, acuarios y sistemas de riego',
    price: '$8.900 ARS',
    imageUrl: '/products/valvula-solenoide.jpg',
  },
  {
    id: 'panel-solar-5w',
    name: 'Panel Solar Monocristalino 5W',
    description: 'Módulo solar compacto para alimentación autónoma de sensores IoT.',
    spec1: 'Conexión: USB Tipo C (5.4V / 6.8V)',
    spec2: 'Protección: Estanqueidad IP65 exterior',
    price: '$70.000 ARS',
    imageUrl: '/products/panel-solar.jpg',
  },
  {
    id: 'lampara-cultivo-full-spectrum',
    name: 'Lámpara LED Cultivo Full Spectrum 50W',
    description: 'Chip LED de espectro completo para fotosíntesis con conexión directa a 220V.',
    spec1: 'Alimentación: 220V AC directo (Driver integrado)',
    spec2: 'Espectro: Full Spectrum (Grow / Crecimiento)',
    price: '$10.000 ARS',
    imageUrl: '/products/lampara-led.jpg',
  },
  {
    id: 'kit-maceta-inteligente',
    name: 'Kit Maceta Autoriego Inteligente IoT',
    description: 'Maceta con depósito de agua, bomba sumergible, sensor e integración ESP32.',
    spec1: 'Incluye: Maceta + Bomba 5V + Sensor + ESP32',
    spec2: 'Capacidad de reserva: 1.5 Litros',
    price: '$60.000 ARS',
    imageUrl: '/products/kit-botania.jpg',
  },
];

  addToCart(product: Product): void {
    console.log('Añadido al carro:', product.name);
  }
}
