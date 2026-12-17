-- DOMINER database schema (Stage 1)
-- Run ONCE on a fresh Supabase project: SQL Editor -> paste -> Run.
-- Then run 002_analytics.sql and 003_seed.sql.

create extension if not exists pgcrypto;

-- ───────────── Profiles & roles ─────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','staff','admin')),
  created_at timestamptz not null default now()
);

create function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('staff','admin'));
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- A signed-in user can never change their own role; only an admin can.
-- (SQL editor / service role have no auth.uid(), so you can bootstrap the first admin there.)
create function public.protect_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an admin can change roles';
  end if;
  return new;
end $$;

create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ───────────── Catalog ─────────────
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  cover_url text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  category text,
  base_price numeric(12,2) not null check (base_price >= 0),
  discount_price numeric(12,2) check (discount_price is null or (discount_price >= 0 and discount_price <= base_price)),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  kind text not null default 'image' check (kind in ('image','video')),
  sort_order int not null default 0
);
create index on public.product_media (product_id, sort_order);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color text not null,
  color_hex text,
  sku text unique,
  stock int not null default 0 check (stock >= 0),
  unique (product_id, size, color)
);
create index on public.product_variants (product_id);

create table public.collection_products (
  collection_id uuid not null references public.collections(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sort_order int not null default 0,
  primary key (collection_id, product_id)
);

-- ───────────── Store settings, discounts, newsletter ─────────────
create table public.store_settings (
  id boolean primary key default true check (id),
  shipping_fee numeric(12,2) not null default 0,
  free_shipping_over numeric(12,2),
  currency text not null default 'EGP'
);

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind text not null check (kind in ('percent','fixed')),
  value numeric(12,2) not null check (value > 0),
  min_subtotal numeric(12,2),
  max_uses int,
  used_count int not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

-- ───────────── Orders ─────────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  anon_id text,                      -- only set if the visitor consented to analytics
  email text not null,
  full_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  governorate text,
  notes text,
  subtotal numeric(12,2) not null default 0,
  discount_total numeric(12,2) not null default 0,
  shipping_fee numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  discount_code text,
  status text not null default 'pending' check (status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  shipping_status text not null default 'not_shipped' check (shipping_status in ('not_shipped','preparing','shipped','delivered','returned')),
  payment_method text not null default 'paymob',
  paymob_order_id text,
  paymob_transaction_id text,
  restocked boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.orders (user_id);
create index on public.orders (created_at);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size text,
  color text,
  unit_price numeric(12,2) not null,
  quantity int not null check (quantity > 0)
);
create index on public.order_items (order_id);
create index on public.order_items (product_id);

-- ───────────── Analytics events (consent-based, anonymous) ─────────────
create table public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event_type text not null check (event_type in ('page_view','product_view','add_to_cart','begin_checkout','purchase')),
  anon_id text,                      -- random id in the visitor's browser; no IP, no fingerprinting
  user_id uuid references auth.users(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  path text
);
create index on public.analytics_events (created_at);
create index on public.analytics_events (event_type, created_at);
create index on public.analytics_events (anon_id);

-- ───────────── Order logic (runs server-side, prices never trusted from the browser) ─────────────
create function public.create_order(p_items jsonb, p_shipping jsonb, p_code text default null, p_anon_id text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_order_id uuid;
  v_subtotal numeric(12,2) := 0;
  v_discount numeric(12,2) := 0;
  v_fee numeric(12,2);
  v_free_over numeric(12,2);
  v_item jsonb;
  v_qty int;
  v_unit numeric(12,2);
  v record;
  c public.discount_codes%rowtype;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty';
  end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Too many items'; end if;
  if coalesce(trim(p_shipping->>'email'),'') = '' or coalesce(trim(p_shipping->>'full_name'),'') = ''
     or coalesce(trim(p_shipping->>'phone'),'') = '' or coalesce(trim(p_shipping->>'address'),'') = ''
     or coalesce(trim(p_shipping->>'city'),'') = '' then
    raise exception 'Missing shipping information';
  end if;

  select shipping_fee, free_shipping_over into v_fee, v_free_over from public.store_settings where id = true;
  v_fee := coalesce(v_fee, 0);

  insert into public.orders (user_id, anon_id, email, full_name, phone, address, city, governorate, notes)
  values (auth.uid(), nullif(p_anon_id,''), lower(trim(p_shipping->>'email')), trim(p_shipping->>'full_name'),
          trim(p_shipping->>'phone'), trim(p_shipping->>'address'), trim(p_shipping->>'city'),
          nullif(trim(p_shipping->>'governorate'),''), nullif(trim(p_shipping->>'notes'),''))
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 20 then raise exception 'Invalid quantity'; end if;

    select pv.id as variant_id, pv.product_id, pv.size, pv.color, pv.stock,
           p.name, p.base_price, p.discount_price, p.is_active
      into v
      from public.product_variants pv join public.products p on p.id = pv.product_id
      where pv.id = (v_item->>'variant_id')::uuid
      for update of pv;

    if not found or not v.is_active then raise exception 'A product in your cart is no longer available'; end if;
    if v.stock < v_qty then raise exception 'Not enough stock for %', v.name; end if;

    v_unit := coalesce(v.discount_price, v.base_price);
    update public.product_variants set stock = stock - v_qty where id = v.variant_id;
    insert into public.order_items (order_id, product_id, variant_id, product_name, size, color, unit_price, quantity)
    values (v_order_id, v.product_id, v.variant_id, v.name, v.size, v.color, v_unit, v_qty);
    v_subtotal := v_subtotal + v_unit * v_qty;
  end loop;

  if p_code is not null and trim(p_code) <> '' then
    select * into c from public.discount_codes
      where upper(code) = upper(trim(p_code)) and is_active
        and (expires_at is null or expires_at > now())
        and (max_uses is null or used_count < max_uses)
      for update;
    if not found then raise exception 'Invalid or expired discount code'; end if;
    if c.min_subtotal is not null and v_subtotal < c.min_subtotal then
      raise exception 'Order does not meet the minimum for this code';
    end if;
    v_discount := case c.kind when 'percent' then round(v_subtotal * c.value / 100, 2) else least(c.value, v_subtotal) end;
    update public.discount_codes set used_count = used_count + 1 where id = c.id;
  end if;

  if v_free_over is not null and (v_subtotal - v_discount) >= v_free_over then v_fee := 0; end if;

  update public.orders
     set subtotal = v_subtotal, discount_total = v_discount, discount_code = c.code,
         shipping_fee = v_fee, total = v_subtotal - v_discount + v_fee
   where id = v_order_id;

  return v_order_id;
end $$;

grant execute on function public.create_order(jsonb, jsonb, text, text) to anon, authenticated;

-- Records the 'purchase' analytics event ONLY when an order really becomes paid,
-- and returns stock when an order is cancelled or its payment fails.
create function public.orders_before_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.payment_status = 'paid' and old.payment_status is distinct from 'paid' then
    insert into public.analytics_events (event_type, anon_id, user_id, order_id)
    values ('purchase', new.anon_id, new.user_id, new.id);
  end if;
  if not old.restocked
     and ((new.status = 'cancelled' and old.status <> 'cancelled')
       or (new.payment_status = 'failed' and old.payment_status <> 'failed')) then
    update public.product_variants pv set stock = pv.stock + oi.quantity
      from public.order_items oi where oi.order_id = new.id and oi.variant_id = pv.id;
    new.restocked := true;
  end if;
  return new;
end $$;

create trigger orders_before_update before update on public.orders
  for each row execute function public.orders_before_update();

-- Guest-safe order lookup (order id + email) for the confirmation page.
create function public.get_order_public(p_order_id uuid, p_email text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order', to_jsonb(o) - 'user_id' - 'anon_id' - 'paymob_transaction_id' - 'restocked',
    'items', coalesce((select jsonb_agg(to_jsonb(i)) from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  from public.orders o
  where o.id = p_order_id and (lower(o.email) = lower(trim(p_email)) or o.user_id = auth.uid());
$$;
grant execute on function public.get_order_public(uuid, text) to anon, authenticated;

-- Public best sellers (only counts PAID orders; exposes no customer data).
create function public.best_sellers(p_limit int default 8)
returns table (product_id uuid, units bigint)
language sql stable security definer set search_path = public as $$
  select oi.product_id, sum(oi.quantity)::bigint
  from public.order_items oi join public.orders o on o.id = oi.order_id
  where o.payment_status = 'paid' and oi.product_id is not null
  group by oi.product_id order by 2 desc limit least(greatest(p_limit, 1), 24);
$$;
grant execute on function public.best_sellers(int) to anon, authenticated;

-- ───────────── Row Level Security ─────────────
alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_media enable row level security;
alter table public.product_variants enable row level security;
alter table public.collection_products enable row level security;
alter table public.store_settings enable row level security;
alter table public.discount_codes enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.analytics_events enable row level security;

create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_update_admin on public.profiles for update using (public.is_admin());

create policy collections_read on public.collections for select using (is_active or public.is_staff());
create policy collections_staff on public.collections for all using (public.is_staff()) with check (public.is_staff());

create policy products_read on public.products for select using (is_active or public.is_staff());
create policy products_staff on public.products for all using (public.is_staff()) with check (public.is_staff());

create policy media_read on public.product_media for select using (true);
create policy media_staff on public.product_media for all using (public.is_staff()) with check (public.is_staff());

create policy variants_read on public.product_variants for select using (true);
create policy variants_staff on public.product_variants for all using (public.is_staff()) with check (public.is_staff());

create policy colprod_read on public.collection_products for select using (true);
create policy colprod_staff on public.collection_products for all using (public.is_staff()) with check (public.is_staff());

create policy settings_read on public.store_settings for select using (true);
create policy settings_staff on public.store_settings for update using (public.is_staff()) with check (public.is_staff());

create policy discounts_staff on public.discount_codes for all using (public.is_staff()) with check (public.is_staff());

create policy newsletter_insert on public.newsletter_subscribers for insert
  with check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254);
create policy newsletter_staff on public.newsletter_subscribers for select using (public.is_staff());

-- Orders can only be CREATED through create_order(); customers read their own; staff manage all.
create policy orders_read_own on public.orders for select using (user_id = auth.uid() or public.is_staff());
create policy orders_staff_update on public.orders for update using (public.is_staff()) with check (public.is_staff());
create policy order_items_read on public.order_items for select
  using (public.is_staff() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- Anyone may record funnel events (never 'purchase' - that is written by the trigger only). Only staff can read them.
create policy events_insert on public.analytics_events for insert
  with check (event_type <> 'purchase' and (user_id is null or user_id = auth.uid()));
create policy events_staff_read on public.analytics_events for select using (public.is_staff());

-- ───────────── Storage (product images & videos) ─────────────
insert into storage.buckets (id, name, public) values ('product-media', 'product-media', true)
  on conflict (id) do nothing;

create policy "product media public read" on storage.objects for select using (bucket_id = 'product-media');
create policy "product media staff insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-media' and public.is_staff());
create policy "product media staff update" on storage.objects for update to authenticated
  using (bucket_id = 'product-media' and public.is_staff());
create policy "product media staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-media' and public.is_staff());
