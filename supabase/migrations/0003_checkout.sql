-- Checkout support: rate limiting, webhook dedupe, stock reservation, atomic order placement.
-- All functions are service-role only (called from server routes).

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits int not null default 0
);
create table public.webhook_events (
  id text primary key,
  provider text not null default 'razorpay',
  event text,
  received_at timestamptz not null default now()
);
alter table public.rate_limits enable row level security;
alter table public.webhook_events enable row level security;

alter table public.payments add column if not exists needs_refund boolean not null default false;

create or replace function public.rate_limit_hit(p_key text, p_max int, p_window_seconds int) returns boolean
language plpgsql as $$
declare v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;

-- Releases one pending order: frees reserved stock and the coupon use. Idempotent.
create or replace function public.release_order(p_order uuid) returns boolean
language plpgsql as $$
declare v_coupon uuid;
begin
  update public.orders set status = 'cancelled', reserved_until = null
  where id = p_order and status = 'pending'
  returning coupon_id into v_coupon;
  if not found then return false; end if;

  update public.batches b set qty_reserved = b.qty_reserved - s.q
  from (select batch_id, sum(quantity)::int as q from public.order_items
        where order_id = p_order and batch_id is not null group by batch_id) s
  where b.id = s.batch_id;

  if v_coupon is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0) where id = v_coupon;
  end if;
  update public.payments set status = 'failed', failure_reason = 'reservation expired'
  where order_id = p_order and status in ('created', 'authorized');
  return true;
end $$;

create or replace function public.release_expired_orders() returns int
language plpgsql as $$
declare r record; n int := 0;
begin
  for r in select id from public.orders where status = 'pending' and reserved_until is not null and reserved_until < now() loop
    if public.release_order(r.id) then n := n + 1; end if;
  end loop;
  delete from public.rate_limits where window_start < now() - interval '1 day';
  return n;
end $$;

-- Turns a pending order into paid (online) or processing (COD) and commits stock. Idempotent.
create or replace function public.confirm_order(p_order uuid) returns boolean
language plpgsql as $$
begin
  update public.orders
  set status = case when payment_method = 'cod' then 'processing'::public.order_status else 'paid'::public.order_status end,
      reserved_until = null
  where id = p_order and status = 'pending';
  if not found then return false; end if;

  update public.batches b
  set qty_on_hand = b.qty_on_hand - s.q, qty_reserved = b.qty_reserved - s.q
  from (select batch_id, sum(quantity)::int as q from public.order_items
        where order_id = p_order and batch_id is not null group by batch_id) s
  where b.id = s.batch_id;
  return true;
end $$;

-- Creates the order, reserves stock first-expiry-first-out and counts the coupon, all in one transaction.
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql as $$
declare
  v_order public.orders%rowtype;
  it jsonb;
  b record;
  v_variant uuid;
  v_need int;
  v_take int;
  v_unit int;
  v_coupon uuid := nullif(p ->> 'coupon_id', '')::uuid;
begin
  perform public.release_expired_orders();

  if v_coupon is not null then
    update public.coupons set used_count = used_count + 1
    where id = v_coupon and is_active and (usage_limit is null or used_count < usage_limit);
    if not found then raise exception 'coupon_unavailable'; end if;
  end if;

  insert into public.orders (
    contact_email, contact_phone, shipping_address, subtotal_paise, discount_paise, shipping_paise,
    tax_paise, total_paise, coupon_id, coupon_code, gift_message, payment_method, reserved_until
  ) values (
    nullif(p ->> 'contact_email', ''), p ->> 'contact_phone', p -> 'shipping_address',
    (p ->> 'subtotal')::int, (p ->> 'discount')::int, (p ->> 'shipping')::int,
    (p ->> 'tax')::int, (p ->> 'total')::int, v_coupon, nullif(p ->> 'coupon_code', ''),
    nullif(p ->> 'gift_message', ''), (p ->> 'payment_method')::public.payment_method,
    now() + make_interval(mins => (p ->> 'reserve_minutes')::int)
  ) returning * into v_order;

  for it in select * from jsonb_array_elements(p -> 'items') loop
    v_variant := nullif(it ->> 'variant_id', '')::uuid;
    v_need := (it ->> 'qty')::int;
    v_unit := (it ->> 'unit_price')::int;

    if v_variant is null then
      insert into public.order_items (order_id, product_name, variant_label, sku, unit_price_paise, quantity, gst_rate, line_total_paise)
      values (v_order.id, it ->> 'product_name', it ->> 'variant_label', it ->> 'sku', v_unit, v_need, (it ->> 'gst_rate')::numeric, v_unit * v_need);
      continue;
    end if;

    for b in
      select id, qty_on_hand - qty_reserved as avail from public.batches
      where variant_id = v_variant and expires_on > current_date and qty_on_hand - qty_reserved > 0
      order by expires_on for update
    loop
      exit when v_need = 0;
      v_take := least(v_need, b.avail);
      update public.batches set qty_reserved = qty_reserved + v_take where id = b.id;
      insert into public.order_items (order_id, variant_id, batch_id, product_name, variant_label, sku, unit_price_paise, quantity, gst_rate, line_total_paise)
      values (v_order.id, v_variant, b.id, it ->> 'product_name', it ->> 'variant_label', it ->> 'sku', v_unit, v_take, (it ->> 'gst_rate')::numeric, v_unit * v_take);
      v_need := v_need - v_take;
    end loop;

    if v_need > 0 then raise exception 'out_of_stock:%', it ->> 'sku'; end if;
  end loop;

  return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number, 'access_token', v_order.access_token);
end $$;

revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
revoke all on function public.release_order(uuid) from public, anon, authenticated;
revoke all on function public.release_expired_orders() from public, anon, authenticated;
revoke all on function public.confirm_order(uuid) from public, anon, authenticated;
revoke all on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;
grant execute on function public.release_order(uuid) to service_role;
grant execute on function public.release_expired_orders() to service_role;
grant execute on function public.confirm_order(uuid) to service_role;
grant execute on function public.place_order(jsonb) to service_role;
