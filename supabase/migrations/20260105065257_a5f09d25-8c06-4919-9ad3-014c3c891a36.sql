-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'waiter' CHECK (role IN ('waiter', 'cashier', 'manager', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tables table for restaurant floor plan
CREATE TABLE public.tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number INTEGER NOT NULL UNIQUE,
  capacity INTEGER NOT NULL DEFAULT 4,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'reserved', 'cleaning')),
  floor TEXT NOT NULL DEFAULT 'Ground Floor',
  current_order_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create menu_items table
CREATE TABLE public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  category TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  available BOOLEAN NOT NULL DEFAULT true,
  image TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create orders table
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID NOT NULL REFERENCES public.tables(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'cooking', 'ready', 'served')),
  waiter_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create order_items table
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'cooking', 'ready', 'served')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create invoices table
CREATE TABLE public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id),
  table_number INTEGER NOT NULL,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_type TEXT CHECK (discount_type IN ('percentage', 'fixed')),
  coupon_code TEXT,
  tip NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'FINAL', 'PAID', 'UNPAID', 'VOID', 'REFUNDED')),
  cashier_id UUID REFERENCES public.profiles(id),
  approved_by UUID REFERENCES public.profiles(id),
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create invoice_items table
CREATE TABLE public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  price NUMERIC(10,2) NOT NULL,
  notes TEXT
);

-- Create vendors table
CREATE TABLE public.vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact TEXT,
  email TEXT,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create stock_items table
CREATE TABLE public.stock_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  current_stock NUMERIC(10,2) NOT NULL DEFAULT 0,
  min_stock NUMERIC(10,2) NOT NULL DEFAULT 0,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create stock_movements table
CREATE TABLE public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_item_id UUID NOT NULL REFERENCES public.stock_items(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('IN', 'OUT', 'WASTAGE', 'ADJUST')),
  quantity NUMERIC(10,2) NOT NULL,
  reason TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create purchase_orders table
CREATE TABLE public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES public.vendors(id),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'RECEIVED', 'CANCELLED')),
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create purchase_order_items table
CREATE TABLE public.purchase_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  stock_item_id UUID NOT NULL REFERENCES public.stock_items(id),
  quantity NUMERIC(10,2) NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL,
  received_quantity NUMERIC(10,2)
);

-- Create discounts table
CREATE TABLE public.discounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
  value NUMERIC(10,2) NOT NULL,
  description TEXT,
  valid_from TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  valid_until TIMESTAMP WITH TIME ZONE,
  usage_limit INTEGER,
  usage_count INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create audit_logs table
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for authenticated users (restaurant staff)
CREATE POLICY "Staff can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Staff can view all tables" ON public.tables FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can update tables" ON public.tables FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Staff can view menu items" ON public.menu_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Managers can manage menu items" ON public.menu_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view orders" ON public.orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage orders" ON public.orders FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view order items" ON public.order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage order items" ON public.order_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view invoices" ON public.invoices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage invoices" ON public.invoices FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view invoice items" ON public.invoice_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage invoice items" ON public.invoice_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view vendors" ON public.vendors FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage vendors" ON public.vendors FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view stock items" ON public.stock_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage stock items" ON public.stock_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view stock movements" ON public.stock_movements FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage stock movements" ON public.stock_movements FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view purchase orders" ON public.purchase_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage purchase orders" ON public.purchase_orders FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view purchase order items" ON public.purchase_order_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage purchase order items" ON public.purchase_order_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view discounts" ON public.discounts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage discounts" ON public.discounts FOR ALL TO authenticated USING (true);
CREATE POLICY "Staff can view audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "System can insert audit logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- Create trigger function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'waiter')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function for updating timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create update triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_tables_updated_at BEFORE UPDATE ON public.tables FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_menu_items_updated_at BEFORE UPDATE ON public.menu_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_order_items_updated_at BEFORE UPDATE ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_vendors_updated_at BEFORE UPDATE ON public.vendors FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_stock_items_updated_at BEFORE UPDATE ON public.stock_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_purchase_orders_updated_at BEFORE UPDATE ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_discounts_updated_at BEFORE UPDATE ON public.discounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tables;

-- Seed initial data for tables
INSERT INTO public.tables (number, capacity, status, floor) VALUES
(1, 2, 'available', 'Ground Floor'),
(2, 4, 'available', 'Ground Floor'),
(3, 4, 'available', 'Ground Floor'),
(4, 6, 'available', 'Ground Floor'),
(5, 2, 'available', 'Ground Floor'),
(6, 8, 'available', 'Ground Floor'),
(7, 4, 'available', 'First Floor'),
(8, 4, 'available', 'First Floor'),
(9, 6, 'available', 'First Floor'),
(10, 2, 'available', 'Terrace'),
(11, 4, 'available', 'Terrace'),
(12, 6, 'available', 'Terrace');

-- Seed menu items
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

-- Seed stock items
INSERT INTO public.stock_items (name, unit, current_stock, min_stock, price) VALUES
('Tomatoes', 'kg', 15, 10, 4.50),
('Olive Oil', 'L', 5, 8, 12.00),
('Pasta', 'kg', 25, 15, 3.00),
('Ribeye Steak', 'kg', 8, 5, 45.00),
('Salmon Fillet', 'kg', 3, 5, 35.00),
('Mozzarella', 'kg', 6, 4, 18.00),
('Wine - Chianti', 'bottles', 24, 12, 15.00),
('Coffee Beans', 'kg', 2, 3, 25.00);

-- Seed vendors
INSERT INTO public.vendors (name, contact, email, address) VALUES
('Fresh Farms Co.', '+1 555-0101', 'orders@freshfarms.com', '123 Farm Road'),
('Ocean Catch Seafood', '+1 555-0102', 'sales@oceancatch.com', '456 Harbor St'),
('Premium Meats Ltd.', '+1 555-0103', 'info@premiummeats.com', '789 Butcher Lane'),
('Italian Imports', '+1 555-0104', 'orders@italimports.com', '321 Import Ave');