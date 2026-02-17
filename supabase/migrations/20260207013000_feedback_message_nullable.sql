-- Make feedback message optional.
ALTER TABLE public.customer_feedback
  ALTER COLUMN message DROP NOT NULL;
