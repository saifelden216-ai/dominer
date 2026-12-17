-- DOMINER analytics functions (staff only). Everything is computed from real rows in
-- analytics_events / orders / order_items. Nothing is estimated or invented.
-- NOTE: funnel numbers only cover visitors who accepted analytics consent.

create function public.admin_funnel(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;

  with ev as (
    select anon_id, event_type from public.analytics_events
    where created_at >= p_from and created_at < p_to and anon_id is not null
  ), buyers as (select distinct anon_id from ev where event_type = 'purchase')
  select jsonb_build_object(
    'has_data', (select count(*) from ev) > 0,
    'visitors',          (select count(distinct anon_id) from ev where event_type = 'page_view'),
    'product_viewers',   (select count(distinct anon_id) from ev where event_type = 'product_view'),
    'add_to_cart',       (select count(distinct anon_id) from ev where event_type = 'add_to_cart'),
    'checkout_starters', (select count(distinct anon_id) from ev where event_type = 'begin_checkout'),
    'purchasers',        (select count(distinct anon_id) from buyers),
    'cart_abandoners',     (select count(distinct anon_id) from ev where event_type = 'add_to_cart'     and anon_id not in (select anon_id from buyers)),
    'checkout_abandoners', (select count(distinct anon_id) from ev where event_type = 'begin_checkout' and anon_id not in (select anon_id from buyers))
  ) into r;
  return r;
end $$;

create function public.admin_product_performance(p_from timestamptz, p_to timestamptz)
returns table (product_id uuid, name text, views bigint, add_to_carts bigint, units_sold bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  return query
  select p.id, p.name,
    (select count(*) from public.analytics_events e where e.product_id = p.id and e.event_type = 'product_view'  and e.created_at >= p_from and e.created_at < p_to),
    (select count(*) from public.analytics_events e where e.product_id = p.id and e.event_type = 'add_to_cart'   and e.created_at >= p_from and e.created_at < p_to),
    coalesce((select sum(oi.quantity) from public.order_items oi join public.orders o on o.id = oi.order_id
              where oi.product_id = p.id and o.payment_status = 'paid' and o.created_at >= p_from and o.created_at < p_to), 0)::bigint
  from public.products p order by 3 desc;
end $$;

grant execute on function public.admin_funnel(timestamptz, timestamptz) to authenticated;
grant execute on function public.admin_product_performance(timestamptz, timestamptz) to authenticated;
