export type Category = 'Saree' | 'Kurta' | 'Lehenga' | 'Sherwani' | 'Fusion' | 'Custom';

export type Fabric = 'Raw Silk' | 'Organza' | 'Chiffon' | 'Banarasi Silk' | 'Georgette' | 'Velvet' | 'Premium Cotton';

export interface Product {
  id: string;
  name: string;
  nameHi: string;
  description: string;
  descriptionHi: string;
  price: number;
  image: string;
  category: Category;
  fabric: Fabric;
  sizes: string[];
  rating: number;
  reviewsCount: number;
  isFeatured: boolean;
  stock: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedSize: string;
}

export interface Order {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  items: {
    productId: string;
    productName: string;
    productNameHi: string;
    selectedSize: string;
    quantity: number;
    price: number;
  }[];
  total: number;
  date: string;
  status: 'Pending' | 'Shipped' | 'Delivered';
  paymentMethod: string;
}

export type Language = 'en' | 'hi';
