-- Mother Select schema. Money is stored in paise (integer). Prices are GST-inclusive; tax_paise is the included GST portion.

create extension if not exists pgcrypto;

-- ---------- enums ----------
create type public.user_role as enum ('customer', 'admin');
create type public.product_type as enum ('pack', 'tin');
create type public.order_status as enum ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');
create type public.payment_method as enum ('upi', 'card', 'cod');
create type public.payment_status as enum ('created', 'authorized', 'captured', 'failed', 'refunded');
create type public.shipment_status as enum ('pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'returned', 'cancelled');
create type public.discount_type as enum ('percent', 'flat');

-- ---------- helpers ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.phone)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- addresses ----------
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text,
  full_name text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  town text not null,
  state text not null,
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default on public.addresses (user_id) where is_default;
create trigger addresses_updated before update on public.addresses for each row execute function public.set_updated_at();

-- ---------- catalog ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  description text,
  flavor text check (flavor in ('mysore-pak', 'palkova', 'halwa', 'laddu', 'petti')),
  type public.product_type not null default 'pack',
  town text,
  origin_shop text,
  ingredients text[] not null default '{}',
  allergens text[] not null default '{}',
  dietary text[] not null default '{}',
  shelf_life_days int not null check (shelf_life_days > 0),
  image_url text,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  fts tsvector generated always as (
    to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(town, '') || ' ' || coalesce(flavor, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create index products_active_idx on public.products (is_active);
create index products_fts_idx on public.products using gin (fts);
create trigger products_updated before update on public.products for each row execute function public.set_updated_at();

create table public.variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique,
  label text not null,
  weight_g int not null check (weight_g > 0),
  price_paise int not null check (price_paise >= 0),
  mrp_paise int not null check (mrp_paise >= 0),
  gst_rate numeric(4, 2) not null default 5,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (mrp_paise >= price_paise)
);
create index variants_product_idx on public.variants (product_id);
create trigger variants_updated before update on public.variants for each row execute function public.set_updated_at();

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.variants (id) on delete cascade,
  batch_code text not null,
  made_on date not null default current_date,
  expires_on date not null,
  qty_on_hand int not null check (qty_on_hand >= 0),
  qty_reserved int not null default 0 check (qty_reserved >= 0),
  created_at timestamptz not null default now(),
  unique (variant_id, batch_code),
  check (qty_reserved <= qty_on_hand),
  check (expires_on > made_on)
);
create index batches_variant_idx on public.batches (variant_id, expires_on);

-- Public-safe stock numbers (no batch details). Runs with owner rights on purpose.
create view public.variant_stock as
select v.id as variant_id,
       coalesce(sum(b.qty_on_hand - b.qty_reserved) filter (where b.expires_on > current_date), 0)::int as available_qty
from public.variants v
left join public.batches b on b.variant_id = v.id
group by v.id;
grant select on public.variant_stock to anon, authenticated;

-- ---------- coupons ----------
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  description text,
  discount_type public.discount_type not null,
  value int not null check (value > 0),
  min_order_paise int not null default 0,
  max_discount_paise int,
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit int,
  used_count int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (discount_type <> 'percent' or value <= 100)
);
create unique index coupons_code_idx on public.coupons (lower(code));

-- ---------- carts ----------
create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id is not null or session_id is not null)
);
create unique index carts_user_idx on public.carts (user_id) where user_id is not null;
create unique index carts_session_idx on public.carts (session_id) where session_id is not null;
create trigger carts_updated before update on public.carts for each row execute function public.set_updated_at();

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.variants (id) on delete cascade,
  quantity int not null check (quantity between 1 and 50),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);
create index cart_items_cart_idx on public.cart_items (cart_id);

-- ---------- orders ----------
create sequence public.order_number_seq start 10001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('INI-' || nextval('public.order_number_seq')),
  user_id uuid references public.profiles (id) on delete set null,
  access_token uuid not null default gen_random_uuid(),
  contact_email text,
  contact_phone text not null,
  status public.order_status not null default 'pending',
  shipping_address jsonb not null,
  subtotal_paise int not null check (subtotal_paise >= 0),
  discount_paise int not null default 0 check (discount_paise >= 0),
  shipping_paise int not null default 0 check (shipping_paise >= 0),
  tax_paise int not null default 0 check (tax_paise >= 0),
  total_paise int not null check (total_paise >= 0),
  coupon_id uuid references public.coupons (id) on delete set null,
  coupon_code text,
  gift_message text check (char_length(gift_message) <= 300),
  payment_method public.payment_method,
  reserved_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total_paise = subtotal_paise - discount_paise + shipping_paise)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, reserved_until);
create trigger orders_updated before update on public.orders for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.variants (id) on delete set null,
  batch_id uuid references public.batches (id) on delete set null,
  product_name text not null,
  variant_label text not null,
  sku text not null,
  unit_price_paise int not null check (unit_price_paise >= 0),
  quantity int not null check (quantity > 0),
  gst_rate numeric(4, 2) not null default 5,
  line_total_paise int not null check (line_total_paise >= 0)
);
create index order_items_order_idx on public.order_items (order_id);

-- ---------- payments ----------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'razorpay',
  method public.payment_method not null,
  status public.payment_status not null default 'created',
  amount_paise int not null check (amount_paise >= 0),
  currency text not null default 'INR',
  provider_order_id text unique,
  provider_payment_id text unique,
  signature_verified boolean not null default false,
  failure_reason text,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);
create trigger payments_updated before update on public.payments for each row execute function public.set_updated_at();

-- ---------- shipments ----------
create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'shiprocket',
  provider_order_id text,
  provider_shipment_id text,
  awb_code text,
  courier_name text,
  status public.shipment_status not null default 'pending',
  tracking_url text,
  transit_days int,
  estimated_delivery date,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shipments_order_idx on public.shipments (order_id);
create trigger shipments_updated before update on public.shipments for each row execute function public.set_updated_at();

-- ---------- reviews ----------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  title text check (char_length(title) <= 120),
  body text check (char_length(body) <= 2000),
  is_approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_product_idx on public.reviews (product_id) where is_approved;
create trigger reviews_updated before update on public.reviews for each row execute function public.set_updated_at();

create or replace function public.has_purchased(p_product uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.orders o
    join public.order_items oi on oi.order_id = o.id
    join public.variants v on v.id = oi.variant_id
    where o.user_id = auth.uid() and o.status = 'delivered' and v.product_id = p_product
  );
$$;

create or replace function public.reviews_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    new.user_id = old.user_id;
    new.product_id = old.product_id;
    new.is_approved = false;
  end if;
  return new;
end $$;
create trigger reviews_guard_update before update on public.reviews for each row execute function public.reviews_guard();
