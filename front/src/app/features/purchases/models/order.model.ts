export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  originalUnitPrice?: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  userId: string;
  subtotalAmount?: number;
  discountPercent?: number;
  discountAmount?: number;
  totalAmount: number;
  shippingAddress: string;
  shippingPostalCode: string;
  shippingDistanceKm: number | null;
  shippingAmount: number;
  status: 'pending' | 'approved' | 'rejected' | 'shipped' | string;
  mpPaymentId: string | null;
  createdAt: string;
  items: OrderItem[];
}
