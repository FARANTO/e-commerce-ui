export type UserRole = "customer" | "admin";
export type RecordStatus = "active" | "inactive";
export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";
export type PaymentStatus = "pending" | "processing" | "success" | "failed";

export type Category = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  createdAt: string;
};

export type Product = {
  id: string;
  name: string;
  shortDescription: string;
  description: string;
  price: number;
  categoryId: string;
  categorySlug: string;
  sizes: string[];
  colors: string[];
  images: Record<string, string>;
  stockByVariant: Record<string, number>;
  active: boolean;
  createdAt: string;
};

export type User = {
  id: string;
  email: string;
  passwordHash: string | null;
  role: UserRole;
  status: RecordStatus;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  avatar: string;
  createdAt: string;
};

export type ShippingAddress = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
};

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  image: string;
  size: string;
  color: string;
  quantity: number;
  lineTotal: number;
};

export type Order = {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  shipping: ShippingAddress;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type Payment = {
  id: string;
  orderId: string;
  userId: string;
  fullName: string;
  email: string;
  amount: number;
  status: PaymentStatus;
  createdAt: string;
};

export type Session = {
  userId: string;
  expiresAt: number;
};

export type PublicUser = Omit<User, "passwordHash">;

export const variantKey = (size: string, color: string) =>
  `${size.toLowerCase()}|${color.toLowerCase()}`;
