-- How-to instruction sets for the public "See It in Action" tab.

create table if not exists public.instruction_sets (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  subtitle text not null default '',
  list_style text not null default 'numbered' check (list_style in ('numbered', 'bullets')),
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.instruction_media (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.instruction_sets (id) on delete cascade,
  kind text not null check (kind in ('image', 'video', 'video_link')),
  storage_path text,
  video_url text,
  poster_path text,
  alt text not null default '',
  caption text not null default '',
  sort_order int not null default 0
);

create table if not exists public.instruction_steps (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.instruction_sets (id) on delete cascade,
  text text not null default '',
  sort_order int not null default 0
);

create index if not exists instruction_sets_sort_idx on public.instruction_sets (sort_order);
create index if not exists instruction_media_set_idx on public.instruction_media (set_id, sort_order);
create index if not exists instruction_steps_set_idx on public.instruction_steps (set_id, sort_order);

alter table public.instruction_sets enable row level security;
alter table public.instruction_media enable row level security;
alter table public.instruction_steps enable row level security;

drop policy if exists instruction_sets_select_public on public.instruction_sets;
create policy instruction_sets_select_public on public.instruction_sets
  for select to anon, authenticated
  using (is_published = true or public.is_admin());

drop policy if exists instruction_sets_write on public.instruction_sets;
create policy instruction_sets_write on public.instruction_sets
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists instruction_media_select_public on public.instruction_media;
create policy instruction_media_select_public on public.instruction_media
  for select to anon, authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.instruction_sets s
      where s.id = set_id and s.is_published = true
    )
  );

drop policy if exists instruction_media_write on public.instruction_media;
create policy instruction_media_write on public.instruction_media
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists instruction_steps_select_public on public.instruction_steps;
create policy instruction_steps_select_public on public.instruction_steps
  for select to anon, authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.instruction_sets s
      where s.id = set_id and s.is_published = true
    )
  );

drop policy if exists instruction_steps_write on public.instruction_steps;
create policy instruction_steps_write on public.instruction_steps
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on table public.instruction_sets, public.instruction_media, public.instruction_steps
  to anon, authenticated, service_role;
grant insert, update, delete on table public.instruction_sets, public.instruction_media, public.instruction_steps
  to authenticated, service_role;

update storage.buckets
set
  file_size_limit = 52428800,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/svg+xml',
    'image/gif',
    'image/x-icon',
    'image/vnd.microsoft.icon',
    'video/mp4',
    'video/webm'
  ]
where id = 'site-media';

insert into public.instruction_sets (id, title, subtitle, list_style, sort_order, is_published)
values (
  'e7c4a1d0-5b2f-4c8e-9a11-000000000001',
  'How to use an ExernCard',
  '',
  'numbered',
  0,
  true
)
on conflict (id) do nothing;

insert into public.instruction_media (id, set_id, kind, storage_path, poster_path, alt, sort_order)
select
  'e7c4a1d0-5b2f-4c8e-9a11-000000000010',
  'e7c4a1d0-5b2f-4c8e-9a11-000000000001',
  'video',
  null,
  'products/shared-card-pocket.jpg',
  'Gold ExernCard held against a jacket, used as the video poster',
  0
where not exists (
  select 1 from public.instruction_media
  where id = 'e7c4a1d0-5b2f-4c8e-9a11-000000000010'
);

insert into public.instruction_steps (id, set_id, text, sort_order)
select v.id, 'e7c4a1d0-5b2f-4c8e-9a11-000000000001', v.text, v.sort_order
from (values
  ('e7c4a1d0-5b2f-4c8e-9a11-000000000011'::uuid, 'Tap your card on a phone', 0),
  ('e7c4a1d0-5b2f-4c8e-9a11-000000000012'::uuid, 'Your profile opens instantly', 1),
  ('e7c4a1d0-5b2f-4c8e-9a11-000000000013'::uuid, 'Save or connect with one touch', 2)
) as v(id, text, sort_order)
where not exists (select 1 from public.instruction_steps s where s.id = v.id);
