-- Exern Group CMS: content + admin auth helpers.
-- Public site can SELECT. Only rows in public.admins can write.

create extension if not exists "pgcrypto";

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

create table if not exists public.site_text (
  key text primary key,
  group_key text not null,
  label text not null,
  value text not null default '',
  kind text not null default 'text' check (kind in ('text', 'longtext', 'url')),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_images (
  id uuid primary key default gen_random_uuid(),
  slot_key text not null,
  group_key text not null,
  device text not null check (device in ('desktop', 'mobile', 'shared')),
  storage_path text not null,
  alt text not null default '',
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  unique (slot_key, device, sort_order)
);

create table if not exists public.slides (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  headline text not null,
  highlight_text text not null default '',
  body text not null default '',
  icon text not null default 'impression'
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date_label text not null default '',
  location text not null default '',
  summary text not null default '',
  description text not null default '',
  details text not null default '',
  cover_path text,
  sort_order int not null default 0,
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.event_images (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  storage_path text not null,
  sort_order int not null default 0
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order int not null default 0,
  is_published boolean not null default true
);

create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  url text not null default '',
  sort_order int not null default 0,
  is_visible boolean not null default true
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null default '',
  logo_path text,
  sort_order int not null default 0,
  is_visible boolean not null default true
);

create index if not exists site_text_group_idx on public.site_text (group_key);
create index if not exists site_images_slot_idx on public.site_images (slot_key, device, sort_order);
create index if not exists slides_sort_idx on public.slides (sort_order);
create index if not exists events_sort_idx on public.events (sort_order);
create index if not exists faqs_sort_idx on public.faqs (sort_order);
create index if not exists social_links_sort_idx on public.social_links (sort_order);
create index if not exists partners_sort_idx on public.partners (sort_order);

alter table public.admins enable row level security;
alter table public.site_text enable row level security;
alter table public.site_images enable row level security;
alter table public.slides enable row level security;
alter table public.events enable row level security;
alter table public.event_images enable row level security;
alter table public.faqs enable row level security;
alter table public.social_links enable row level security;
alter table public.partners enable row level security;

-- Admins table: only admins can read who is admin; no public insert
drop policy if exists admins_select on public.admins;
create policy admins_select on public.admins
  for select to authenticated
  using (public.is_admin());

drop policy if exists admins_write on public.admins;
create policy admins_write on public.admins
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Helper macro pattern for content tables
do $$
declare
  t text;
begin
  foreach t in array array[
    'site_text', 'site_images', 'slides', 'events', 'event_images',
    'faqs', 'social_links', 'partners'
  ]
  loop
    execute format('drop policy if exists %I_select on public.%I', t, t);
    execute format(
      'create policy %I_select on public.%I for select to anon, authenticated using (true)',
      t, t
    );
    execute format('drop policy if exists %I_insert on public.%I', t, t);
    execute format(
      'create policy %I_insert on public.%I for insert to authenticated with check (public.is_admin())',
      t, t
    );
    execute format('drop policy if exists %I_update on public.%I', t, t);
    execute format(
      'create policy %I_update on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())',
      t, t
    );
    execute format('drop policy if exists %I_delete on public.%I', t, t);
    execute format(
      'create policy %I_delete on public.%I for delete to authenticated using (public.is_admin())',
      t, t
    );
  end loop;
end $$;

-- Storage bucket
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/svg+xml',
    'image/gif'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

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
