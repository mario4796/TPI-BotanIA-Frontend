export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  userId: string;
  totalAmount: number;
  status: 'pending' | 'approved' | 'rejected' | 'shipped' | string;
  mpPaymentId: string | null;
  createdAt: string;
  items: OrderItem[];
}
