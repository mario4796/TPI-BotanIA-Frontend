export interface ProductImage {
  id: string;
  productId: string;
  imageUrl: string;
  isMain: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  title: string;
  description: string | null;
  stock: number;
  price: number;
  createdAt: string;
  images: ProductImage[];
}

export function productImage(product: Product): string {
  return product.images.find((image) => image.isMain)?.imageUrl
    ?? product.images[0]?.imageUrl
    ?? '/products/kit-botania.jpg';
}
