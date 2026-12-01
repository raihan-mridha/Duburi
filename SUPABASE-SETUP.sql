-- ============================================================================
-- DUBURI (duburi.org) — PRODUCTION SUPABASE SETUP FOR WRITINGS & ADMIN STUDIO
-- ============================================================================
-- 1. In Supabase Dashboard -> Authentication -> Providers -> Email:
--    Turn OFF "Enable Signups" so nobody else can ever create an account.
-- 2. In Authentication -> Users -> Add User:
--    Create ONE user with your exact admin email (e.g. admin@duburi.org).
-- 3. Replace 'admin@duburi.org' below if you use a different admin email,
--    then paste & run this entire script in the Supabase SQL Editor.
-- ============================================================================

create table if not exists public.writings (
  id text primary key,
  slug text unique not null,
  title text not null,
  bn_subtitle text default '',
  category text not null default 'Reflection',
  excerpt text not null,
  body text not null,
  cover_image text default '',
  inline_images jsonb not null default '{}'::jsonb,
  status text not null default 'published' check (status in ('published', 'draft')),
  likes integer not null default 0 check (likes >= 0),
  dislikes integer not null default 0 check (dislikes >= 0),
  published_at text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.writings enable row level security;

-- Public visitors can ONLY read published writings
drop policy if exists "Public read published writings" on public.writings;
create policy "Public read published writings"
  on public.writings for select
  using (status = 'published' or lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org'));

-- ONLY the single verified admin email can insert, update, or delete writings
drop policy if exists "Admin insert writings" on public.writings;
create policy "Admin insert writings"
  on public.writings for insert
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org'));

drop policy if exists "Admin update writings" on public.writings;
create policy "Admin update writings"
  on public.writings for update
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org'))
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org'));

drop policy if exists "Admin delete writings" on public.writings;
create policy "Admin delete writings"
  on public.writings for delete
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org'));

-- Secure public Like / Dislike counter RPC (no login required, no direct table write access)
create or replace function public.react_to_writing(
  p_id text,
  p_like_delta integer,
  p_dislike_delta integer
)
returns table(likes integer, dislikes integer)
language plpgsql
security definer
as $$
begin
  if p_like_delta not in (-1, 0, 1) or p_dislike_delta not in (-1, 0, 1) then
    raise exception 'Invalid reaction delta';
  end if;

  update public.writings
     set likes = greatest(0, writings.likes + p_like_delta),
         dislikes = greatest(0, writings.dislikes + p_dislike_delta)
   where id = p_id and status = 'published';

  return query
    select w.likes, w.dislikes from public.writings w where w.id = p_id;
end;
$$;

grant execute on function public.react_to_writing(text, integer, integer) to anon, authenticated;

-- Safe migration if upgrading an existing v36/v37 writings table:
alter table public.writings add column if not exists cover_image text default '';
alter table public.writings add column if not exists inline_images jsonb not null default '{}'::jsonb;
