import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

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
  imports: [RouterLink],
  selector: 'app-product-detail',
  styleUrl: './product-detail.css',
  templateUrl: './product-detail.html',
})
export class ProductDetail {
  readonly product: Product[] = [
    {
      id: 'kit-maceta-inteligente',
      name: 'Kit Maceta Autoriego Inteligente IoT',
      description: 'Maceta con depósito de agua, bomba sumergible, sensor e integración ESP32.',
      spec1: 'Incluye: Maceta + Bomba 5V + Sensor + ESP32',
      spec2: 'Capacidad de reserva: 1.5 Litros',
      price: '$60.000 ARS',
      imageUrl: '/products/kit-botania.jpg',
    },
  ]
}
