-- Add updated_at to invoices for update trigger compatibility.
ALTER TABLE public.invoices
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE
DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL;

-- Backfill any existing rows if needed.
UPDATE public.invoices
SET updated_at = TIMEZONE('utc'::text, NOW())
WHERE updated_at IS NULL;
