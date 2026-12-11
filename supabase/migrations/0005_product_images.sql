-- Product photos: extra gallery images per product, and a public storage bucket for uploads.
-- Run once in the Supabase SQL editor BEFORE deploying the matching code.

alter table public.products add column if not exists gallery text[] not null default '{}';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

-- Uploads are done by the server with the service role, so no write policies are needed.
-- The bucket is public, so anyone can view an image by its URL.
