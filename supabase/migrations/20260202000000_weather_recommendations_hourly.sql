-- Hourly weather-mode recommendations cache for POS updates and future analytics.
CREATE TABLE IF NOT EXISTS public.weather_recommendations_hourly (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  hour_bucket TIMESTAMP WITH TIME ZONE NOT NULL,
  city TEXT NOT NULL,
  temperature_c DECIMAL(5,2) NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('Warm', 'Regular', 'Cool', 'Extreme Heat')),
  payload JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(hour_bucket, city)
);

ALTER TABLE public.weather_recommendations_hourly ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read hourly recommendations" ON public.weather_recommendations_hourly;
CREATE POLICY "Authenticated users can read hourly recommendations" ON public.weather_recommendations_hourly
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can write hourly recommendations" ON public.weather_recommendations_hourly;
CREATE POLICY "Authenticated users can write hourly recommendations" ON public.weather_recommendations_hourly
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated users can update hourly recommendations" ON public.weather_recommendations_hourly;
CREATE POLICY "Authenticated users can update hourly recommendations" ON public.weather_recommendations_hourly
  FOR UPDATE USING (auth.role() = 'authenticated');
