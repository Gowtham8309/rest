-- Allow public (anon) read access to menu items for public menu page.
DROP POLICY IF EXISTS "Public can view menu items" ON public.menu_items;
CREATE POLICY "Public can view menu items" ON public.menu_items
  FOR SELECT TO anon USING (true);
