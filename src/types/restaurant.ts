export type UserRole = 'waiter' | 'cashier' | 'manager' | 'admin';

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning';

export type OrderStatus = 'pending' | 'sent' | 'cooking' | 'ready' | 'served';

export type InvoiceStatus = 'DRAFT' | 'FINAL' | 'PAID' | 'UNPAID' | 'VOID' | 'REFUNDED';

export type StockMovementType = 'IN' | 'OUT' | 'WASTAGE' | 'ADJUST';

export interface Table {
  id: string;
  number: number;
  capacity: number;
  status: TableStatus;
  floor: string;
  current_order_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  tags: string[];
  available: boolean;
  image?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  notes?: string | null;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  menu_items?: MenuItem;
}

export interface Order {
  id: string;
  table_id: string;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  waiter_id: string | null;
  discount_id?: string | null;
  discount_code?: string | null;
  discount_type?: string | null;
  discount_value?: number | null;
  order_items?: OrderItem[];
  tables?: Table;
  profiles?: {
    id: string;
    email: string;
    full_name: string | null;
    role: UserRole;
  };
}

export interface Invoice {
  id: string;
  order_id: string;
  table_number: number;
  subtotal: number;
  discount: number;
  discount_type?: 'percentage' | 'fixed' | null;
  coupon_code?: string | null;
  tip: number;
  total: number;
  status: InvoiceStatus;
  created_at: string;
  paid_at?: string | null;
  cashier_id?: string | null;
  approved_by?: string | null;
  invoice_items?: InvoiceItem[];
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  menu_item_id: string;
  quantity: number;
  price: number;
  notes?: string | null;
  menu_items?: MenuItem;
}

export interface Vendor {
  id: string;
  name: string;
  contact: string;
  email: string;
  address: string;
  created_at: string;
  updated_at: string;
}

export interface StockItem {
  id: string;
  name: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  price: number;
  created_at: string;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  stock_item_id: string;
  type: StockMovementType;
  quantity: number;
  reason?: string | null;
  created_at: string;
  created_by: string | null;
  profiles?: {
    id: string;
    email: string;
    full_name: string | null;
    role: UserRole;
  };
}

export interface PurchaseOrder {
  id: string;
  vendor_id: string;
  status: 'DRAFT' | 'SENT' | 'RECEIVED' | 'CANCELLED';
  total_amount: number;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  vendors?: Vendor;
  purchase_order_items?: PurchaseOrderItem[];
  profiles?: {
    id: string;
    email: string;
    full_name: string | null;
    role: UserRole;
  };
}

export interface PurchaseOrderItem {
  id: string;
  purchase_order_id: string;
  stock_item_id: string;
  quantity: number;
  unit_price: number;
  received_quantity?: number | null;
  stock_items?: StockItem;
}

export interface GoodsReceivedNote {
  id: string;
  purchase_order_id: string;
  received_at: string;
  received_by: string | null;
  notes?: string | null;
}

export interface VendorBill {
  id: string;
  vendor_id: string;
  purchase_order_id?: string | null;
  amount: number;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  due_date: string;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  table_name: string;
  record_id?: string | null;
  old_values?: any;
  new_values?: any;
  created_at: string;
  profiles?: {
    id: string;
    email: string;
    full_name: string | null;
    role: UserRole;
  };
}

export interface TableReservation {
  id: string;
  table_id: string;
  customer_name: string;
  customer_phone: string;
  party_size: number;
  reserved_start: string;
  reserved_end: string;
  status: 'reserved' | 'cancelled' | 'completed';
  created_by?: string | null;
  created_at: string;
}

export interface Discount {
  id: string;
  code: string;
  type: 'percentage' | 'fixed' | 'bogo' | 'happy_hour' | 'category';
  value: number;
  description: string;
  valid_from: string;
  valid_until?: string | null;
  usage_limit?: number | null;
  usage_count: number;
  active: boolean;
  min_bill?: number | null;
  max_discount?: number | null;
  category?: string | null;
  buy_qty?: number | null;
  get_qty?: number | null;
  start_time?: string | null;
  end_time?: string | null;
  usage_limit_per_day?: number | null;
  usage_limit_per_customer?: number | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface WeatherData {
  temp: number;
  condition: string;
  icon: string;
  description: string;
}
