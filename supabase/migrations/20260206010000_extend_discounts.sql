-- Extend discounts to support more types and rules.
ALTER TABLE public.discounts
  DROP CONSTRAINT IF EXISTS discounts_type_check;

ALTER TABLE public.discounts
  ADD CONSTRAINT discounts_type_check
  CHECK (type IN ('percentage', 'fixed', 'bogo', 'happy_hour', 'category'));

ALTER TABLE public.discounts
  ADD COLUMN IF NOT EXISTS min_bill DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS max_discount DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS buy_qty INTEGER,
  ADD COLUMN IF NOT EXISTS get_qty INTEGER,
  ADD COLUMN IF NOT EXISTS start_time TIME,
  ADD COLUMN IF NOT EXISTS end_time TIME,
  ADD COLUMN IF NOT EXISTS usage_limit_per_day INTEGER,
  ADD COLUMN IF NOT EXISTS usage_limit_per_customer INTEGER;
