-- Structural seed only: store settings + the four collections. No products, orders, customers or numbers.
insert into public.store_settings (id, shipping_fee, free_shipping_over) values (true, 0, null)
  on conflict (id) do nothing;   -- set your real shipping fee later from the admin dashboard / SQL

insert into public.collections (slug, name, sort_order) values
  ('summer', 'Summer', 1),
  ('winter', 'Winter', 2),
  ('essentials', 'Essentials', 3),
  ('limited-edition', 'Limited Edition', 4)
on conflict (slug) do nothing;

-- Make yourself admin AFTER creating your user in Supabase -> Authentication -> Users:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOU@EXAMPLE.COM');
