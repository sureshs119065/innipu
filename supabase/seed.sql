-- DEMO DATA: 20 products, all flagged is_demo = true (SKUs start with DEMO-, descriptions start with [DEMO]).
-- Remove before launch:  delete from public.products where is_demo;  delete from public.categories where slug in ('mysore-pak','palkova','halwa','laddu','petti');
-- Ingredients and allergens are placeholders. Verify with each partner shop before launch.

insert into public.categories (slug, name, sort_order) values
  ('mysore-pak', 'Mysore Pak', 1),
  ('palkova', 'Palkova', 2),
  ('halwa', 'Halwa', 3),
  ('laddu', 'Laddu', 4),
  ('petti', 'Gift Tins', 5)
on conflict (slug) do nothing;

create temp table _demo (
  slug text, name text, flavor text, type public.product_type, town text, shop text,
  base_paise int, weight_g int, blurb text
);

insert into _demo values
  ('classic-mysore-pak',   'Classic Mysore Pak',   'mysore-pak', 'pack', 'Mysuru', 'Demo Guru Sweets', 22000, 250, 'Crisp edges, melting centre, loads of ghee.'),
  ('soft-mysore-pak',      'Soft Mysore Pak',      'mysore-pak', 'pack', 'Mysuru', 'Demo Guru Sweets', 24000, 250, 'The soft, fudgy style that melts on the tongue.'),
  ('cashew-mysore-pak',    'Cashew Mysore Pak',    'mysore-pak', 'pack', 'Mysuru', 'Demo Guru Sweets', 29000, 250, 'Classic Mysore Pak studded with roasted cashew.'),
  ('dry-fruit-mysore-pak', 'Dry Fruit Mysore Pak', 'mysore-pak', 'pack', 'Mysuru', 'Demo Guru Sweets', 32000, 250, 'Almond, cashew and pistachio in ghee-rich Mysore Pak.'),
  ('classic-palkova',      'Classic Palkova',      'palkova', 'pack', 'Srivilliputhur', 'Demo Amma Milk Sweets', 21000, 250, 'Slow-reduced milk, sandy and sweet.'),
  ('badam-palkova',        'Badam Palkova',        'palkova', 'pack', 'Srivilliputhur', 'Demo Amma Milk Sweets', 28000, 250, 'Palkova with ground almond.'),
  ('date-palkova',         'Date Palkova',         'palkova', 'pack', 'Srivilliputhur', 'Demo Amma Milk Sweets', 26000, 250, 'Less sugar, sweetened with dates.'),
  ('kesar-palkova',        'Kesar Palkova',        'palkova', 'pack', 'Srivilliputhur', 'Demo Amma Milk Sweets', 30000, 250, 'Saffron-scented palkova.'),
  ('tirunelveli-halwa',    'Tirunelveli Halwa',    'halwa', 'pack', 'Tirunelveli', 'Demo Nellai Halwa House', 20000, 250, 'Glossy wheat halwa in the Tirunelveli style.'),
  ('cashew-wheat-halwa',   'Cashew Wheat Halwa',   'halwa', 'pack', 'Tirunelveli', 'Demo Nellai Halwa House', 23000, 250, 'Wheat halwa with fried cashew.'),
  ('kasi-halwa',           'Kasi Halwa',           'halwa', 'pack', 'Tirunelveli', 'Demo Nellai Halwa House', 19000, 250, 'Ash gourd halwa, soft and translucent.'),
  ('badam-halwa',          'Badam Halwa',          'halwa', 'pack', 'Tirunelveli', 'Demo Nellai Halwa House', 34000, 250, 'Rich almond halwa finished with ghee.'),
  ('motichoor-laddu',      'Motichoor Laddu',      'laddu', 'pack', 'Madurai', 'Demo Maami Kitchen', 21000, 250, 'Tiny boondi pearls pressed into soft laddus.'),
  ('besan-laddu',          'Besan Laddu',          'laddu', 'pack', 'Madurai', 'Demo Maami Kitchen', 20000, 250, 'Roasted gram flour, ghee and cardamom.'),
  ('rava-laddu',           'Rava Laddu',           'laddu', 'pack', 'Madurai', 'Demo Maami Kitchen', 18000, 250, 'Semolina laddu with coconut and cashew.'),
  ('dry-fruit-laddu',      'Dry Fruit Laddu',      'laddu', 'pack', 'Madurai', 'Demo Maami Kitchen', 32000, 250, 'Dates, nuts and seeds, no refined sugar.'),
  ('mini-petti',           'Mini Petti',           'petti', 'tin', 'Coimbatore', 'Demo Kovai Sweets', 44900, 250, 'A pocket tin with four sweets.'),
  ('classic-petti',        'Classic Petti',        'petti', 'tin', 'Coimbatore', 'Demo Kovai Sweets', 84900, 500, 'Five sweets in the signature Mother Select tin.'),
  ('festive-petti',        'Festive Petti',        'petti', 'tin', 'Coimbatore', 'Demo Kovai Sweets', 159900, 1000, 'The big festival tin with six sweets.'),
  ('mysore-pak-gift-tin',  'Mysore Pak Gift Tin',  'petti', 'tin', 'Mysuru', 'Demo Guru Sweets', 59900, 500, 'Three kinds of Mysore Pak in one gift tin.');

insert into public.products
  (slug, category_id, name, description, flavor, type, town, origin_shop, ingredients, allergens, dietary, shelf_life_days, is_active, is_demo)
select d.slug,
       (select id from public.categories c where c.slug = d.flavor),
       d.name,
       '[DEMO] ' || d.blurb,
       d.flavor, d.type, d.town, d.shop,
       case d.flavor
         when 'mysore-pak' then array['gram flour','ghee','sugar']
         when 'palkova'    then array['milk','sugar','ghee']
         when 'halwa'      then array['wheat','sugar','ghee','cashew']
         when 'laddu'      then array['gram flour','sugar','ghee','cashew','cardamom']
         else array['assorted sweets','ghee','sugar','nuts']
       end,
       case d.flavor
         when 'mysore-pak' then array['milk']
         when 'palkova'    then array['milk']
         when 'halwa'      then array['gluten','milk','tree nuts']
         when 'laddu'      then array['milk','tree nuts']
         else array['gluten','milk','tree nuts']
       end,
       array['vegetarian'],
       case d.flavor when 'mysore-pak' then 20 when 'palkova' then 5 when 'halwa' then 15 when 'laddu' then 15 else 10 end,
       true, true
from _demo d;

-- Packs: 250 g and 500 g. Tins: one size.
insert into public.variants (product_id, sku, label, weight_g, price_paise, mrp_paise, gst_rate)
select p.id,
       'DEMO-' || upper(replace(d.slug, '-', '_')) || '-' || s.w,
       case when s.w >= 1000 then (s.w / 1000) || ' kg' else s.w || ' g' end,
       s.w,
       (d.base_paise * s.mult)::int / 100 * 100,
       ((d.base_paise * s.mult * 1.1)::int / 100 + 1) * 100,
       5
from _demo d
join public.products p on p.slug = d.slug
cross join lateral (
  select w, mult from (values (250, 1.0), (500, 1.9)) as t(w, mult) where d.type = 'pack'
  union all
  select d.weight_g, 1.0 where d.type = 'tin'
) s;

-- One fresh batch per variant.
insert into public.batches (variant_id, batch_code, made_on, expires_on, qty_on_hand)
select v.id, 'DEMO-B1', current_date - 1, current_date - 1 + p.shelf_life_days, 40
from public.variants v
join public.products p on p.id = v.product_id
where p.is_demo;

drop table _demo;
