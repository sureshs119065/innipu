-- Row Level Security. The service role (server-side only) bypasses RLS:
-- carts for guests, orders, payments, shipments and coupon checks are written by server code only.

alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.variants enable row level security;
alter table public.batches enable row level security;
alter table public.coupons enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.shipments enable row level security;
alter table public.reviews enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = 'customer');
create policy profiles_admin_all on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- addresses
create policy addresses_owner on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy addresses_admin_read on public.addresses for select to authenticated
  using (public.is_admin());

-- catalog (public read, admin write)
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy categories_admin on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy products_read on public.products for select to anon, authenticated
  using (is_active or public.is_admin());
create policy products_admin on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy variants_read on public.variants for select to anon, authenticated
  using (
    public.is_admin()
    or (is_active and exists (select 1 from public.products p where p.id = variants.product_id and p.is_active))
  );
create policy variants_admin on public.variants for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- batches: admin only (public sees counts through the variant_stock view)
create policy batches_admin on public.batches for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- coupons: no public access, so codes cannot be listed. Validated server-side.
create policy coupons_admin on public.coupons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- carts (signed-in users only; guest carts go through the server)
create policy carts_owner on public.carts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cart_items_owner on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_items.cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_items.cart_id and c.user_id = auth.uid()));

-- orders and children: owners read, admins manage, writes only via service role
create policy orders_owner_read on public.orders for select to authenticated using (user_id = auth.uid());
create policy orders_admin on public.orders for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy order_items_owner_read on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_items.order_id and o.user_id = auth.uid()));
create policy order_items_admin on public.order_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy payments_owner_read on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = payments.order_id and o.user_id = auth.uid()));
create policy payments_admin on public.payments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy shipments_owner_read on public.shipments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = shipments.order_id and o.user_id = auth.uid()));
create policy shipments_admin on public.shipments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- reviews: public reads approved, verified buyers write, admins moderate
create policy reviews_read on public.reviews for select to anon, authenticated
  using (is_approved or user_id = auth.uid() or public.is_admin());
create policy reviews_insert on public.reviews for insert to authenticated
  with check (user_id = auth.uid() and is_approved = false and public.has_purchased(product_id));
create policy reviews_update_own on public.reviews for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy reviews_delete_own on public.reviews for delete to authenticated
  using (user_id = auth.uid());
create policy reviews_admin on public.reviews for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
