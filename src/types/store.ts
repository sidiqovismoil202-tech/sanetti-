export type Category = 'koylak' | 'kurtka';

export type ShirtSize = 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'XXXL';
export type JacketSize = '46' | '48' | '50' | '52' | '54' | '56';
export type ProductSize = ShirtSize | JacketSize;

export type OrderStatus = 'yangi' | 'tasdiqlandi' | 'yetkazildi';

export interface Product {
  id: string;
  name: string;
  category: Category;
  price: number;
  sizes: string[];
  description: string;
  imageData: string;
  inStock: boolean;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  category: Category;
  size: string;
  quantity: number;
  unitPrice: number;
  imageData: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  category: Category;
  size: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: OrderItem[];
  totalAmount: number;
  paymentMethod: 'naqd';
  status: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmailJsConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

export interface EmailSendResult {
  ok: boolean;
  skipped?: boolean;
  message: string;
}
