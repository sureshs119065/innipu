-- Part 7: tracking events, admin cancel with restock, review guard that lets server code moderate.

alter table public.shipments add column if not exists events jsonb not null default '[]'::jsonb;
alter table public.shipments add column if not exists last_synced_at timestamptz;
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists reviews_pending_idx on public.reviews (created_at desc) where not is_approved;

-- Service-role writes (admin server actions run after a role check) keep their is_approved value.
create or replace function public.reviews_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    new.user_id = old.user_id;
    new.product_id = old.product_id;
    new.is_approved = false;
  end if;
  return new;
end $$;

-- Cancels an order. Pending: frees reservations. Paid/processing: puts committed stock back and flags refunds.
create or replace function public.cancel_order(p_order uuid) returns text
language plpgsql as $$
declare v public.orders%rowtype;
begin
  select * into v from public.orders where id = p_order for update;
  if not found then return 'not_found'; end if;
  if v.status = 'pending' then
    perform public.release_order(p_order);
    return 'released';
  end if;
  if v.status not in ('paid', 'processing') then return 'not_allowed'; end if;

  update public.batches b set qty_on_hand = b.qty_on_hand + s.q
  from (select batch_id, sum(quantity)::int as q from public.order_items
        where order_id = p_order and batch_id is not null group by batch_id) s
  where b.id = s.batch_id;

  if v.coupon_id is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0) where id = v.coupon_id;
  end if;
  update public.orders set status = 'cancelled', reserved_until = null where id = p_order;
  update public.payments set needs_refund = true where order_id = p_order and status = 'captured';
  update public.payments set status = 'failed', failure_reason = 'cancelled'
  where order_id = p_order and method = 'cod' and status = 'created';
  update public.shipments set status = 'cancelled' where order_id = p_order and status = 'pending';
  return 'cancelled';
end $$;

revoke all on function public.cancel_order(uuid) from public, anon, authenticated;
grant execute on function public.cancel_order(uuid) to service_role;

-- Make yourself admin (run once in the SQL editor after signing in):
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
