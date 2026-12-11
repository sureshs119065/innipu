create table if not exists public.shipping_settings (
  id int primary key default 1 check (id = 1),
  flat_shipping_paise int not null default 8000 check (flat_shipping_paise >= 0),
  free_shipping_min_paise int not null default 99900 check (free_shipping_min_paise >= 0),
  cod_fee_paise int not null default 4000 check (cod_fee_paise >= 0),
  updated_at timestamptz not null default now()
);
insert into public.shipping_settings (id) values (1) on conflict do nothing;
alter table public.shipping_settings enable row level security;
create policy "shipping settings are public" on public.shipping_settings for select using (true);
-- writes happen only through the service-role client in the admin action
