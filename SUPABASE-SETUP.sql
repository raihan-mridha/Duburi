-- ============================================================================
-- DUBURI (duburi.org) — PRODUCTION SUPABASE SETUP (v45)
-- Accounts, Role-Based Access Control (Admin / Moderator / Writer / Member),
-- Writings, Comments, Strict Admin-Only Reply Threads & Bookmarks
-- ============================================================================
-- SETUP STEPS:
-- 1. In Supabase Dashboard -> Authentication -> Providers -> Email:
--    * Enable "Allow new users to sign up" so readers can create accounts.
--    * Optional: Disable "Confirm email" for instant sign-up without custom SMTP.
-- 2. In Authentication -> Users -> Add User:
--    * Create your main Admin user (default: admin@duburi.org).
-- 3. If you use a different admin email, replace 'admin@duburi.org' in
--    public.is_super_admin_email() below, then run this entire script in
--    Supabase SQL Editor.
-- 4. Paste your Project URL & Anon Key into assets/js/duburi-config.js.
-- ============================================================================

-- Helper: Primary super-admin email (automatically assigned 'admin' role)
create or replace function public.is_super_admin_email(p_email text)
returns boolean
language sql
immutable
as $$
  select lower(coalesce(p_email, '')) = lower('admin@duburi.org');
$$;

-- ============================================================================
-- 1. USER PROFILES & ROLES ('user', 'writer', 'moderator', 'admin')
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null default '',
  bio text not null default '',
  role text not null default 'user' check (role in ('user', 'writer', 'moderator', 'admin')),
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper functions for RLS (SECURITY DEFINER avoids infinite recursion on profiles)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.role from public.profiles p where p.id = auth.uid() and p.is_blocked = false),
    case when public.is_super_admin_email(auth.jwt() ->> 'email') then 'admin' else 'user' end
  );
$$;

create or replace function public.is_current_user_blocked()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_blocked from public.profiles p where p.id = auth.uid()), false);
$$;

-- Automatically create profile on new user sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned_role text;
  display_name text;
begin
  assigned_role := case when public.is_super_admin_email(new.email) then 'admin' else 'user' end;
  display_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1));
  insert into public.profiles (id, email, name, role, is_blocked)
  values (new.id, lower(new.email), display_name, assigned_role, false)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill any existing auth.users into public.profiles safely
insert into public.profiles (id, email, name, role, is_blocked)
select
  u.id,
  lower(u.email),
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'name'), ''), split_part(u.email, '@', 1)),
  case when public.is_super_admin_email(u.email) then 'admin' else 'user' end,
  false
from auth.users u
on conflict (id) do update
  set role = case when public.is_super_admin_email(excluded.email) then 'admin' else public.profiles.role end;

-- Prevent regular users or moderators from escalating roles or unblocking themselves
create or replace function public.protect_profile_role_and_block()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.current_user_role() <> 'admin' then
    if new.role is distinct from old.role or new.is_blocked is distinct from old.is_blocked then
      raise exception 'Only the Admin can change user roles or block status.';
    end if;
  end if;
  if old.role = 'admin' and (new.role <> 'admin' or new.is_blocked = true) then
    raise exception 'Primary Admin account cannot be demoted or blocked.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_role on public.profiles;
create trigger trg_protect_profile_role
  before update on public.profiles
  for each row execute procedure public.protect_profile_role_and_block();

-- Profiles RLS Policies
drop policy if exists "Profiles read self or staff" on public.profiles;
create policy "Profiles read self or staff"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.current_user_role() in ('admin', 'moderator')
  );

drop policy if exists "Profiles update self or admin" on public.profiles;
create policy "Profiles update self or admin"
  on public.profiles for update
  using (
    auth.uid() = id
    or public.current_user_role() = 'admin'
  )
  with check (
    auth.uid() = id
    or public.current_user_role() = 'admin'
  );

-- Admin-only RPC to permanently remove a non-admin user (cascades cleanly)
create or replace function public.admin_delete_user(p_target_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target_role text;
begin
  if public.current_user_role() <> 'admin' then
    raise exception 'Only Admin can remove users.';
  end if;
  select role into target_role from public.profiles where id = p_target_id;
  if target_role = 'admin' then
    raise exception 'Cannot remove the Admin account.';
  end if;
  delete from auth.users where id = p_target_id;
  return true;
end;
$$;

grant execute on function public.admin_delete_user(uuid) to authenticated;

-- ============================================================================
-- 2. WRITINGS TABLE & ROLE-BASED POLICIES
-- ============================================================================
create table if not exists public.writings (
  id text primary key,
  slug text unique not null,
  title text not null,
  bn_subtitle text default '',
  category text not null default 'Reflections',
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

alter table public.writings add column if not exists cover_image text default '';
alter table public.writings add column if not exists inline_images jsonb not null default '{}'::jsonb;
-- v45: Manual Bilingual Support (English & Bangla) + Series / Multi-Part Grouping
alter table public.writings add column if not exists primary_lang text not null default 'en' check (primary_lang in ('en', 'bn'));
alter table public.writings add column if not exists alt_lang text not null default '' check (alt_lang in ('', 'en', 'bn'));
alter table public.writings add column if not exists alt_title text not null default '';
alter table public.writings add column if not exists alt_excerpt text not null default '';
alter table public.writings add column if not exists alt_body text not null default '';
alter table public.writings add column if not exists series_name text not null default '';
alter table public.writings add column if not exists series_slug text not null default '';
alter table public.writings add column if not exists series_part integer;
alter table public.writings add column if not exists series_total integer;
alter table public.writings add column if not exists formatting jsonb;
alter table public.writings add column if not exists quiz jsonb not null default '[]'::jsonb;
create index if not exists idx_writings_series on public.writings(series_slug, series_part);
alter table public.writings enable row level security;

drop policy if exists "Public read published writings" on public.writings;
create policy "Public read published writings"
  on public.writings for select
  using (
    status = 'published'
    or public.current_user_role() in ('admin', 'moderator', 'writer')
  );

drop policy if exists "Admin insert writings" on public.writings;
drop policy if exists "Staff insert writings" on public.writings;
create policy "Staff insert writings"
  on public.writings for insert
  with check (
    public.current_user_role() in ('admin', 'moderator', 'writer')
    and not public.is_current_user_blocked()
  );

drop policy if exists "Admin update writings" on public.writings;
drop policy if exists "Staff update writings" on public.writings;
create policy "Staff update writings"
  on public.writings for update
  using (
    public.current_user_role() in ('admin', 'moderator', 'writer')
    and not public.is_current_user_blocked()
  )
  with check (
    public.current_user_role() in ('admin', 'moderator', 'writer')
    and not public.is_current_user_blocked()
  );

drop policy if exists "Admin delete writings" on public.writings;
drop policy if exists "AdminMod delete writings" on public.writings;
create policy "AdminMod delete writings"
  on public.writings for delete
  using (
    public.current_user_role() in ('admin', 'moderator')
    and not public.is_current_user_blocked()
  );

-- Secure public Like / Dislike RPC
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

-- ============================================================================
-- 3. COMMENTS & STRICT ADMIN-ONLY REPLY THREADS
--    - Any authenticated, non-blocked user can comment on a writing (parent_id IS NULL).
--    - Other users CANNOT reply to each other.
--    - Admin & Moderator can reply to any comment thread.
--    - Original comment author can reply back ONLY after Admin/Moderator replied.
-- ============================================================================
create table if not exists public.comments (
  id text primary key,
  writing_id text not null,
  writing_slug text not null,
  writing_title text not null default '',
  parent_id text references public.comments(id) on delete cascade,
  root_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  author_email text not null,
  author_role text not null default 'user' check (author_role in ('user', 'writer', 'moderator', 'admin')),
  body text not null check (length(trim(body)) > 0),
  is_read_by_user boolean not null default true,
  is_read_by_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_writing on public.comments(writing_id, created_at);
create index if not exists idx_comments_root on public.comments(root_id, created_at);
create index if not exists idx_comments_user on public.comments(user_id);

alter table public.comments enable row level security;

-- Helper: check if caller is allowed to reply to a root comment
create or replace function public.can_reply_to_comment(p_root_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    not public.is_current_user_blocked()
    and (
      public.current_user_role() in ('admin', 'moderator')
      or (
        exists (
          select 1 from public.comments root
          where root.id = p_root_id and root.parent_id is null and root.user_id = auth.uid()
        )
        and exists (
          select 1 from public.comments rep
          where rep.root_id = p_root_id
            and rep.parent_id is not null
            and rep.author_role in ('admin', 'moderator')
        )
      )
    );
$$;

drop policy if exists "Public read comments" on public.comments;
create policy "Public read comments"
  on public.comments for select
  using (true);

drop policy if exists "Authenticated insert comments with strict reply rules" on public.comments;
create policy "Authenticated insert comments with strict reply rules"
  on public.comments for insert
  with check (
    auth.uid() = user_id
    and not public.is_current_user_blocked()
    and (
      parent_id is null
      or public.can_reply_to_comment(root_id)
    )
  );

drop policy if exists "Update comment read flags" on public.comments;
create policy "Update comment read flags"
  on public.comments for update
  using (
    public.current_user_role() in ('admin', 'moderator')
    or exists (
      select 1 from public.comments root
      where root.id = comments.root_id and root.user_id = auth.uid()
    )
  )
  with check (
    public.current_user_role() in ('admin', 'moderator')
    or exists (
      select 1 from public.comments root
      where root.id = comments.root_id and root.user_id = auth.uid()
    )
  );

drop policy if exists "Delete own comment or staff moderate" on public.comments;
create policy "Delete own comment or staff moderate"
  on public.comments for delete
  using (
    auth.uid() = user_id
    or public.current_user_role() in ('admin', 'moderator')
  );

-- ============================================================================
-- 4. SAVED WRITINGS / BOOKMARKS (Member Sanctuary)
-- ============================================================================
create table if not exists public.bookmarks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  writing_id text not null,
  writing_slug text not null,
  created_at timestamptz not null default now(),
  unique(user_id, writing_id)
);

alter table public.bookmarks enable row level security;

drop policy if exists "Bookmarks self access" on public.bookmarks;
create policy "Bookmarks self access"
  on public.bookmarks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- v75: Member-Only Login Gate & Per-Content Private User Access Control
alter table public.writings add column if not exists access_level text not null default 'members';
alter table public.writings add column if not exists allowed_users jsonb not null default '[]'::jsonb;

-- v80: Per-Language Writing Audio URLs (relative /media/audio/... paths)
alter table public.writings add column if not exists audio_url text not null default '';
alter table public.writings add column if not exists alt_audio_url text not null default '';
