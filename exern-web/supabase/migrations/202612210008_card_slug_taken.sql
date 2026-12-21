create or replace function public.card_slug_taken(check_slug text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists(select 1 from public.cards where slug = check_slug);
$$;

revoke all on function public.card_slug_taken(text) from public;
grant execute on function public.card_slug_taken(text) to anon, authenticated;
