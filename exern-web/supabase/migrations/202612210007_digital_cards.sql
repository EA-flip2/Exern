-- Digital business cards: owner profiles, published cards, public views.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  slug text not null unique,
  name text not null default '',
  content jsonb not null default '{}'::jsonb,
  design jsonb not null default '{}'::jsonb,
  published boolean not null default false,
  view_count int not null default 0 check (view_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cards_owner_idx on public.cards (owner_id, updated_at desc);
create index if not exists cards_slug_published_idx on public.cards (slug) where published = true;

alter table public.profiles enable row level security;
alter table public.cards enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists cards_select_public_or_owner on public.cards;
create policy cards_select_public_or_owner on public.cards
  for select to anon, authenticated
  using (published = true or owner_id = auth.uid());

drop policy if exists cards_insert_own on public.cards;
create policy cards_insert_own on public.cards
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists cards_update_own on public.cards;
create policy cards_update_own on public.cards
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists cards_delete_own on public.cards;
create policy cards_delete_own on public.cards
  for delete to authenticated
  using (owner_id = auth.uid());

create or replace function public.handle_new_card_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_card_user();

create or replace function public.increment_card_views(card_slug text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.cards
  set view_count = view_count + 1
  where slug = card_slug and published = true;
$$;

revoke all on function public.increment_card_views(text) from public;
grant execute on function public.increment_card_views(text) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'card-media',
  'card-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists card_media_public_read on storage.objects;
create policy card_media_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'card-media');

drop policy if exists card_media_owner_insert on storage.objects;
create policy card_media_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'card-media'
    and split_part(name, '/', 1) = auth.uid()::text
  );

drop policy if exists card_media_owner_update on storage.objects;
create policy card_media_owner_update on storage.objects
  for update to authenticated
  using (bucket_id = 'card-media' and split_part(name, '/', 1) = auth.uid()::text)
  with check (bucket_id = 'card-media' and split_part(name, '/', 1) = auth.uid()::text);

drop policy if exists card_media_owner_delete on storage.objects;
create policy card_media_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'card-media' and split_part(name, '/', 1) = auth.uid()::text);

grant select, insert, update, delete on table public.profiles to authenticated, service_role;
grant select on table public.cards to anon, authenticated, service_role;
grant insert, update, delete on table public.cards to authenticated, service_role;
