-- Add detailed ratings to customer feedback.
ALTER TABLE public.customer_feedback
  ADD COLUMN IF NOT EXISTS food_quality_rating INTEGER CHECK (food_quality_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS service_rating INTEGER CHECK (service_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS delivery_rating INTEGER CHECK (delivery_rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS ambience_rating INTEGER CHECK (ambience_rating BETWEEN 1 AND 5);
