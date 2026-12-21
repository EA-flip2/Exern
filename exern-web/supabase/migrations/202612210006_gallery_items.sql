-- Gallery & Reviews: up to 6 images per device (desktop/mobile).

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  device text not null check (device in ('desktop', 'mobile')),
  storage_path text not null,
  alt text not null default '',
  caption text not null default '',
  sort_order int not null check (sort_order between 0 and 5),
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (device, sort_order)
);

create index if not exists gallery_items_device_sort_idx on public.gallery_items (device, sort_order);

create or replace function public.gallery_items_enforce_cap()
returns trigger
language plpgsql
as $$
begin
  if (
    select count(*) from public.gallery_items where device = new.device
  ) >= 6 then
    raise exception 'You have reached the maximum of 6 images for this gallery.';
  end if;
  return new;
end;
$$;

drop trigger if exists gallery_items_cap on public.gallery_items;
create trigger gallery_items_cap
before insert on public.gallery_items
for each row
execute function public.gallery_items_enforce_cap();

alter table public.gallery_items drop constraint if exists gallery_items_device_sort_order_key;
alter table public.gallery_items add constraint gallery_items_device_sort_order_key unique (device, sort_order) deferrable initially deferred;

alter table public.gallery_items drop constraint if exists gallery_items_caption_len;
alter table public.gallery_items add constraint gallery_items_caption_len check (char_length(caption) <= 40);

alter table public.gallery_items enable row level security;

drop policy if exists gallery_items_select_public on public.gallery_items;
create policy gallery_items_select_public on public.gallery_items
  for select to anon, authenticated
  using (is_visible = true or public.is_admin());

drop policy if exists gallery_items_insert on public.gallery_items;
create policy gallery_items_insert on public.gallery_items
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists gallery_items_update on public.gallery_items;
create policy gallery_items_update on public.gallery_items
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists gallery_items_delete on public.gallery_items;
create policy gallery_items_delete on public.gallery_items
  for delete to authenticated
  using (public.is_admin());

insert into public.site_text (key, group_key, label, value, kind)
values
  ('gallery.title', 'gallery', 'Gallery heading', 'Gallery & Reviews', 'text'),
  ('gallery.subtitle', 'gallery', 'Gallery subtitle', 'Moments and kind words from our customers.', 'text'),
  ('gallery.fit', 'gallery', 'Gallery image fit', 'fill', 'text')
on conflict (key) do nothing;
