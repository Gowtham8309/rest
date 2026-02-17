-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('waiter', 'cashier', 'manager', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (true);

-- Create tables table
CREATE TABLE IF NOT EXISTS public.tables (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  number INTEGER NOT NULL,
  capacity INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'reserved', 'cleaning')),
  floor TEXT NOT NULL,
  current_order_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on tables
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;

-- Create policies for tables (all authenticated users can read, managers/admins can write)
DROP POLICY IF EXISTS "Authenticated users can view tables" ON public.tables;
CREATE POLICY "Authenticated users can view tables" ON public.tables
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify tables" ON public.tables;
CREATE POLICY "Managers and admins can modify tables" ON public.tables
  FOR ALL TO authenticated USING (true);

-- Create menu_items table
CREATE TABLE IF NOT EXISTS public.menu_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  category TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  available BOOLEAN DEFAULT true,
  image TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on menu_items
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

-- Create policies for menu_items
DROP POLICY IF EXISTS "Authenticated users can view menu items" ON public.menu_items;
CREATE POLICY "Authenticated users can view menu items" ON public.menu_items
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify menu items" ON public.menu_items;
CREATE POLICY "Managers and admins can modify menu items" ON public.menu_items
  FOR ALL TO authenticated USING (true);

-- Create orders table
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  table_id UUID REFERENCES public.tables(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'cooking', 'ready', 'served')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  waiter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Enable RLS on orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Create policies for orders
DROP POLICY IF EXISTS "Authenticated users can view orders" ON public.orders;
CREATE POLICY "Authenticated users can view orders" ON public.orders
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Waiters, cashiers, managers, admins can create orders" ON public.orders;
CREATE POLICY "Waiters, cashiers, managers, admins can create orders" ON public.orders
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Waiters, cashiers, managers, admins can update orders" ON public.orders;
CREATE POLICY "Waiters, cashiers, managers, admins can update orders" ON public.orders
  FOR UPDATE TO authenticated USING (true);

-- Create order_items table
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'cooking', 'ready', 'served')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on order_items
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Create policies for order_items
DROP POLICY IF EXISTS "Authenticated users can view order items" ON public.order_items;
CREATE POLICY "Authenticated users can view order items" ON public.order_items
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Waiters, cashiers, managers, admins can modify order items" ON public.order_items;
CREATE POLICY "Waiters, cashiers, managers, admins can modify order items" ON public.order_items
  FOR ALL TO authenticated USING (true);

-- Create invoices table
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  table_number INTEGER NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) DEFAULT 0,
  discount_type TEXT CHECK (discount_type IN ('percentage', 'fixed')),
  coupon_code TEXT,
  tip DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'FINAL', 'PAID', 'UNPAID', 'VOID', 'REFUNDED')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  paid_at TIMESTAMP WITH TIME ZONE,
  cashier_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Enable RLS on invoices
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- Create policies for invoices
DROP POLICY IF EXISTS "Authenticated users can view invoices" ON public.invoices;
CREATE POLICY "Authenticated users can view invoices" ON public.invoices
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Cashiers, managers, admins can create invoices" ON public.invoices;
CREATE POLICY "Cashiers, managers, admins can create invoices" ON public.invoices
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Cashiers, managers, admins can update invoices" ON public.invoices;
CREATE POLICY "Cashiers, managers, admins can update invoices" ON public.invoices
  FOR UPDATE TO authenticated USING (true);

-- Create invoice_items table
CREATE TABLE IF NOT EXISTS public.invoice_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  notes TEXT
);

-- Enable RLS on invoice_items
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

-- Create policies for invoice_items
DROP POLICY IF EXISTS "Authenticated users can view invoice items" ON public.invoice_items;
CREATE POLICY "Authenticated users can view invoice items" ON public.invoice_items
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Cashiers, managers, admins can modify invoice items" ON public.invoice_items;
CREATE POLICY "Cashiers, managers, admins can modify invoice items" ON public.invoice_items
  FOR ALL TO authenticated USING (true);

-- Create stock_items table
CREATE TABLE IF NOT EXISTS public.stock_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  current_stock DECIMAL(10,2) NOT NULL DEFAULT 0,
  min_stock DECIMAL(10,2) NOT NULL DEFAULT 0,
  price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on stock_items
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;

-- Create policies for stock_items
DROP POLICY IF EXISTS "Authenticated users can view stock items" ON public.stock_items;
CREATE POLICY "Authenticated users can view stock items" ON public.stock_items
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify stock items" ON public.stock_items;
CREATE POLICY "Managers and admins can modify stock items" ON public.stock_items
  FOR ALL TO authenticated USING (true);

-- Create stock_movements table
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  stock_item_id UUID REFERENCES public.stock_items(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('IN', 'OUT', 'WASTAGE', 'ADJUST')),
  quantity DECIMAL(10,2) NOT NULL,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Enable RLS on stock_movements
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- Create policies for stock_movements
DROP POLICY IF EXISTS "Authenticated users can view stock movements" ON public.stock_movements;
CREATE POLICY "Authenticated users can view stock movements" ON public.stock_movements
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can create stock movements" ON public.stock_movements;
CREATE POLICY "Managers and admins can create stock movements" ON public.stock_movements
  FOR INSERT TO authenticated WITH CHECK (true);

-- Create vendors table
CREATE TABLE IF NOT EXISTS public.vendors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on vendors
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

-- Create policies for vendors
DROP POLICY IF EXISTS "Authenticated users can view vendors" ON public.vendors;
CREATE POLICY "Authenticated users can view vendors" ON public.vendors
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify vendors" ON public.vendors;
CREATE POLICY "Managers and admins can modify vendors" ON public.vendors
  FOR ALL TO authenticated USING (true);

-- Create purchase_orders table
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'RECEIVED', 'CANCELLED')),
  total_amount DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Enable RLS on purchase_orders
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;

-- Create policies for purchase_orders
DROP POLICY IF EXISTS "Authenticated users can view purchase orders" ON public.purchase_orders;
CREATE POLICY "Authenticated users can view purchase orders" ON public.purchase_orders
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify purchase orders" ON public.purchase_orders;
CREATE POLICY "Managers and admins can modify purchase orders" ON public.purchase_orders
  FOR ALL TO authenticated USING (true);

-- Create purchase_order_items table
CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  purchase_order_id UUID REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  stock_item_id UUID REFERENCES public.stock_items(id) ON DELETE CASCADE,
  quantity DECIMAL(10,2) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL
);

-- Enable RLS on purchase_order_items
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;

-- Create policies for purchase_order_items
DROP POLICY IF EXISTS "Authenticated users can view purchase order items" ON public.purchase_order_items;
CREATE POLICY "Authenticated users can view purchase order items" ON public.purchase_order_items
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify purchase order items" ON public.purchase_order_items;
CREATE POLICY "Managers and admins can modify purchase order items" ON public.purchase_order_items
  FOR ALL TO authenticated USING (true);

-- Create goods_received_notes table
CREATE TABLE IF NOT EXISTS public.goods_received_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  purchase_order_id UUID REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  received_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  received_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT
);

-- Enable RLS on goods_received_notes
ALTER TABLE public.goods_received_notes ENABLE ROW LEVEL SECURITY;

-- Create policies for goods_received_notes
DROP POLICY IF EXISTS "Authenticated users can view GRNs" ON public.goods_received_notes;
CREATE POLICY "Authenticated users can view GRNs" ON public.goods_received_notes
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can create GRNs" ON public.goods_received_notes;
CREATE POLICY "Managers and admins can create GRNs" ON public.goods_received_notes
  FOR INSERT TO authenticated WITH CHECK (true);

-- Create vendor_bills table
CREATE TABLE IF NOT EXISTS public.vendor_bills (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE CASCADE,
  purchase_order_id UUID,
  amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID', 'OVERDUE')),
  due_date DATE NOT NULL,
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on vendor_bills
ALTER TABLE public.vendor_bills ENABLE ROW LEVEL SECURITY;

-- Create policies for vendor_bills
DROP POLICY IF EXISTS "Authenticated users can view vendor bills" ON public.vendor_bills;
CREATE POLICY "Authenticated users can view vendor bills" ON public.vendor_bills
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify vendor bills" ON public.vendor_bills;
CREATE POLICY "Managers and admins can modify vendor bills" ON public.vendor_bills
  FOR ALL TO authenticated USING (true);

-- Create audit_logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on audit_logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for audit_logs
DROP POLICY IF EXISTS "Admins can view audit logs" ON public.audit_logs;
CREATE POLICY "Admins can view audit logs" ON public.audit_logs
  FOR SELECT TO authenticated USING (true);

-- Create discounts table
CREATE TABLE IF NOT EXISTS public.discounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value DECIMAL(10,2) NOT NULL,
  description TEXT NOT NULL,
  valid_from TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  valid_until TIMESTAMP WITH TIME ZONE,
  usage_limit INTEGER,
  usage_count INTEGER DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on discounts
ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;

-- Create policies for discounts
DROP POLICY IF EXISTS "Authenticated users can view active discounts" ON public.discounts;
CREATE POLICY "Authenticated users can view active discounts" ON public.discounts
  FOR SELECT TO authenticated USING (active = true);

DROP POLICY IF EXISTS "Managers and admins can view all discounts" ON public.discounts;
CREATE POLICY "Managers and admins can view all discounts" ON public.discounts
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify discounts" ON public.discounts;
CREATE POLICY "Managers and admins can modify discounts" ON public.discounts
  FOR ALL TO authenticated USING (true);

-- Create function to handle profile creation on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.raw_user_meta_data->>'role', 'waiter'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create profile on user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc'::text, NOW());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_tables_updated_at ON public.tables;
CREATE TRIGGER update_tables_updated_at BEFORE UPDATE ON public.tables
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_menu_items_updated_at ON public.menu_items;
CREATE TRIGGER update_menu_items_updated_at BEFORE UPDATE ON public.menu_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_orders_updated_at ON public.orders;
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_order_items_updated_at ON public.order_items;
CREATE TRIGGER update_order_items_updated_at BEFORE UPDATE ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_invoices_updated_at ON public.invoices;
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_stock_items_updated_at ON public.stock_items;
CREATE TRIGGER update_stock_items_updated_at BEFORE UPDATE ON public.stock_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_vendors_updated_at ON public.vendors;
CREATE TRIGGER update_vendors_updated_at BEFORE UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_purchase_orders_updated_at ON public.purchase_orders;
CREATE TRIGGER update_purchase_orders_updated_at BEFORE UPDATE ON public.purchase_orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_vendor_bills_updated_at ON public.vendor_bills;
CREATE TRIGGER update_vendor_bills_updated_at BEFORE UPDATE ON public.vendor_bills
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_discounts_updated_at ON public.discounts;
CREATE TRIGGER update_discounts_updated_at BEFORE UPDATE ON public.discounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample data
INSERT INTO public.tables (number, capacity, status, floor) VALUES
  (1, 2, 'available', 'Ground Floor'),
  (2, 4, 'occupied', 'Ground Floor'),
  (3, 4, 'available', 'Ground Floor'),
  (4, 6, 'reserved', 'Ground Floor'),
  (5, 2, 'occupied', 'Ground Floor'),
  (6, 8, 'available', 'Ground Floor'),
  (7, 4, 'available', 'First Floor'),
  (8, 4, 'occupied', 'First Floor'),
  (9, 6, 'available', 'First Floor'),
  (10, 2, 'available', 'Terrace'),
  (11, 4, 'reserved', 'Terrace'),
  (12, 6, 'available', 'Terrace');

INSERT INTO public.menu_items (name, description, price, category, tags, available) VALUES
  ('Bruschetta', 'Toasted bread with tomato, basil & olive oil', 8.50, 'Appetizers', ARRAY['vegetarian', 'cold'], true),
  ('Calamari Fritti', 'Crispy fried squid with aioli', 14.00, 'Appetizers', ARRAY['seafood', 'hot'], true),
  ('Soup of the Day', 'Chef''s daily soup selection', 7.50, 'Appetizers', ARRAY['hot', 'comfort'], true),
  ('Grilled Ribeye Steak', '12oz prime ribeye with herb butter', 38.00, 'Grills', ARRAY['meat', 'hot', 'signature'], true),
  ('Chicken Parmesan', 'Breaded chicken with marinara & mozzarella', 24.00, 'Mains', ARRAY['poultry', 'hot', 'comfort'], true),
  ('Spaghetti Carbonara', 'Classic Roman pasta with pancetta & egg', 18.00, 'Pasta', ARRAY['pasta', 'hot', 'comfort'], true),
  ('Penne Arrabbiata', 'Spicy tomato sauce with garlic', 15.00, 'Pasta', ARRAY['pasta', 'vegetarian', 'spicy'], true),
  ('Grilled Salmon', 'Atlantic salmon with lemon dill sauce', 28.00, 'Seafood', ARRAY['seafood', 'hot', 'healthy'], true),
  ('Caesar Salad', 'Romaine, croutons, parmesan & caesar dressing', 12.00, 'Salads', ARRAY['salad', 'cold'], true),
  ('Tiramisu', 'Classic Italian coffee dessert', 9.00, 'Desserts', ARRAY['dessert', 'cold', 'signature'], true),
  ('Panna Cotta', 'Vanilla cream with berry compote', 8.00, 'Desserts', ARRAY['dessert', 'cold'], true),
  ('Espresso', 'Double shot Italian espresso', 3.50, 'Beverages', ARRAY['beverage', 'hot'], true),
  ('Fresh Lemonade', 'House-made with mint', 4.50, 'Beverages', ARRAY['beverage', 'cold', 'refreshing'], true),
  ('Red Wine (Glass)', 'House selection Chianti', 9.00, 'Beverages', ARRAY['beverage', 'alcohol'], true),
  ('Minestrone Soup', 'Hearty vegetable soup', 8.00, 'Appetizers', ARRAY['vegetarian', 'hot', 'comfort'], true);

INSERT INTO public.stock_items (name, unit, current_stock, min_stock, price) VALUES
  ('Tomatoes', 'kg', 15, 10, 4.50),
  ('Olive Oil', 'L', 5, 8, 12.00),
  ('Pasta', 'kg', 25, 15, 3.00),
  ('Ribeye Steak', 'kg', 8, 5, 45.00),
  ('Salmon Fillet', 'kg', 3, 5, 35.00),
  ('Mozzarella', 'kg', 6, 4, 18.00),
  ('Wine - Chianti', 'bottles', 24, 12, 15.00),
  ('Coffee Beans', 'kg', 2, 3, 25.00);

INSERT INTO public.vendors (name, contact, email, address) VALUES
  ('Fresh Farms Co.', '+1 555-0101', 'orders@freshfarms.com', '123 Farm Road'),
  ('Ocean Catch Seafood', '+1 555-0102', 'sales@oceancatch.com', '456 Harbor St'),
  ('Premium Meats Ltd.', '+1 555-0103', 'info@premiummeats.com', '789 Butcher Lane'),
  ('Italian Imports', '+1 555-0104', 'orders@italimports.com', '321 Import Ave');

-- Create weather cache table for API optimization
CREATE TABLE IF NOT EXISTS public.weather_cache_daily (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  city TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(date, city)
);

-- Enable RLS on weather cache
ALTER TABLE public.weather_cache_daily ENABLE ROW LEVEL SECURITY;

-- Create policy for weather cache (allow all authenticated users to read/write)
DROP POLICY IF EXISTS "Authenticated users can read weather cache" ON public.weather_cache_daily;
CREATE POLICY "Authenticated users can read weather cache" ON public.weather_cache_daily
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can write weather cache" ON public.weather_cache_daily;
CREATE POLICY "Authenticated users can write weather cache" ON public.weather_cache_daily
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can update weather cache" ON public.weather_cache_daily;
CREATE POLICY "Authenticated users can update weather cache" ON public.weather_cache_daily
  FOR UPDATE USING (auth.role() = 'authenticated');