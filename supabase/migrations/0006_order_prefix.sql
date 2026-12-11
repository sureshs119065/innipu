-- Order numbers use the Mother Select prefix (MS-10001). Safe to run on a fresh or an existing database.
alter table public.orders alter column order_number set default ('MS-' || nextval('public.order_number_seq'));
update public.orders set order_number = 'MS-' || substr(order_number, 5) where order_number like 'INI-%';
