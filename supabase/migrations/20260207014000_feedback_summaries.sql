-- Daily feedback summaries for manager dashboard.
CREATE TABLE IF NOT EXISTS public.feedback_summaries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  summary_date DATE NOT NULL,
  summary_text TEXT NOT NULL,
  total_feedback INTEGER NOT NULL DEFAULT 0,
  avg_food_quality NUMERIC(3,2),
  avg_service NUMERIC(3,2),
  avg_delivery NUMERIC(3,2),
  avg_ambience NUMERIC(3,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE (summary_date)
);

ALTER TABLE public.feedback_summaries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view feedback summaries" ON public.feedback_summaries;
CREATE POLICY "Authenticated users can view feedback summaries" ON public.feedback_summaries
  FOR SELECT TO authenticated USING (true);
