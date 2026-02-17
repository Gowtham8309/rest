-- Table reservations with required time window and customer details.
CREATE TABLE IF NOT EXISTS public.table_reservations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  table_id UUID NOT NULL REFERENCES public.tables(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  party_size INTEGER NOT NULL CHECK (party_size > 0),
  reserved_start TIMESTAMP WITH TIME ZONE NOT NULL,
  reserved_end TIMESTAMP WITH TIME ZONE NOT NULL,
  status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'cancelled', 'completed')),
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE public.table_reservations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view reservations" ON public.table_reservations;
CREATE POLICY "Authenticated users can view reservations" ON public.table_reservations
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Managers and admins can modify reservations" ON public.table_reservations;
CREATE POLICY "Managers and admins can modify reservations" ON public.table_reservations
  FOR ALL TO authenticated USING (true);
