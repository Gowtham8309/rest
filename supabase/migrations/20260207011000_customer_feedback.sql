-- Public customer feedback submissions.
CREATE TABLE IF NOT EXISTS public.customer_feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_name TEXT,
  customer_phone TEXT,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

ALTER TABLE public.customer_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can submit feedback" ON public.customer_feedback;
CREATE POLICY "Public can submit feedback" ON public.customer_feedback
  FOR INSERT TO anon WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view feedback" ON public.customer_feedback;
CREATE POLICY "Authenticated users can view feedback" ON public.customer_feedback
  FOR SELECT TO authenticated USING (true);
