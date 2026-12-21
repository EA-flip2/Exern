-- Close temporary seed upload holes and lock storage to admins only.
-- Keep public read. Allow favicon mime types used by branding uploads.

drop policy if exists site_media_seed_insert on storage.objects;
drop policy if exists site_media_seed_update on storage.objects;

update storage.buckets
set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/svg+xml',
    'image/gif',
    'image/x-icon',
    'image/vnd.microsoft.icon'
  ]
where id = 'site-media';

-- Ensure privileges match RLS (anon can read content; authenticated writes gated by is_admin()).
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.site_text, public.site_images, public.slides, public.events, public.event_images, public.faqs, public.social_links, public.partners to anon, authenticated, service_role;
grant select, insert, update, delete on table public.admins to authenticated, service_role;
grant insert, update, delete on table public.site_text, public.site_images, public.slides, public.events, public.event_images, public.faqs, public.social_links, public.partners to authenticated, service_role;

-- Keep unique slot identity for device-specific and ordered lists.
create unique index if not exists site_images_slot_device_sort_uidx
  on public.site_images (slot_key, device, sort_order);

-- Recreate admin-only storage write policies in case they were altered.
drop policy if exists site_media_public_read on storage.objects;
create policy site_media_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'site-media');

drop policy if exists site_media_admin_insert on storage.objects;
create policy site_media_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists site_media_admin_update on storage.objects;
create policy site_media_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'site-media' and public.is_admin())
  with check (bucket_id = 'site-media' and public.is_admin());

drop policy if exists site_media_admin_delete on storage.objects;
create policy site_media_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-media' and public.is_admin());
