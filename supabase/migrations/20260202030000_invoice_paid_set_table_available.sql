-- When an invoice is paid, mark the related table as available.
CREATE OR REPLACE FUNCTION public.set_table_available_on_invoice_paid()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'PAID' AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    UPDATE public.tables
    SET status = 'available',
        current_order_id = NULL
    WHERE number = NEW.table_number;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS invoice_paid_set_table_available ON public.invoices;
CREATE TRIGGER invoice_paid_set_table_available
AFTER UPDATE ON public.invoices
FOR EACH ROW
EXECUTE FUNCTION public.set_table_available_on_invoice_paid();
