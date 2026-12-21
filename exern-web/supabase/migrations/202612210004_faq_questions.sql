-- Visitor questions are written and read only through server routes.
-- Public clients cannot select this table.

alter table public.faqs
  add column if not exists show_in_footer boolean not null default false;

with ranked as (
  select id
  from public.faqs
  where is_published = true
  order by sort_order
  limit 4
)
update public.faqs
set show_in_footer = true
where id in (select id from ranked)
  and not exists (select 1 from public.faqs where show_in_footer = true);

create table if not exists public.faq_questions (
  id uuid primary key default gen_random_uuid(),
  public_token uuid not null unique default gen_random_uuid(),
  question text not null,
  name text,
  contact text,
  contact_type text check (contact_type is null or contact_type in ('email', 'phone')),
  consent boolean not null default false,
  status text not null default 'new' check (status in ('new', 'answered', 'published', 'archived')),
  answer text,
  answered_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists faq_questions_created_idx on public.faq_questions (created_at desc);
create index if not exists faq_questions_status_idx on public.faq_questions (status);

alter table public.faq_questions enable row level security;

drop policy if exists faq_questions_admin_select on public.faq_questions;
create policy faq_questions_admin_select on public.faq_questions
  for select to authenticated
  using (public.is_admin());

drop policy if exists faq_questions_admin_update on public.faq_questions;
create policy faq_questions_admin_update on public.faq_questions
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists faq_questions_admin_delete on public.faq_questions;
create policy faq_questions_admin_delete on public.faq_questions
  for delete to authenticated
  using (public.is_admin());

revoke all on table public.faq_questions from anon;
revoke insert on table public.faq_questions from authenticated;
grant select, update, delete on table public.faq_questions to authenticated;
grant all on table public.faq_questions to service_role;

create table if not exists public.faq_question_limits (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists faq_question_limits_ip_idx
  on public.faq_question_limits (ip_hash, created_at desc);

alter table public.faq_question_limits enable row level security;

revoke all on table public.faq_question_limits from anon, authenticated;
grant all on table public.faq_question_limits to service_role;
