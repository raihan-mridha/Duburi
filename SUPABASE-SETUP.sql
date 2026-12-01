-- ============================================================================
-- DUBURI (duburi.org) — PRODUCTION SUPABASE SETUP (v41.7)
-- Writings + Admin Profile/Custom Categories + Reader Accounts + Strict Comments
-- ============================================================================
-- SETUP CHECKLIST:
-- 1. In Supabase Dashboard -> Authentication -> Providers -> Email:
--    KEEP "Enable Signups" ON so readers can create comment-only accounts.
--    (Do NOT worry: the RLS policies below strictly lock ALL writing publishing,
--    editing, deleting, and site settings to ONLY your single admin email!)
-- 2. In Authentication -> Users -> Add User:
--    Create your single admin account (e.g. admin@duburi.org) and confirm email.
-- 3. Replace 'admin@duburi.org' below if you use a different admin email,
--    then paste & run this entire script in the Supabase SQL Editor.
-- ============================================================================

-- 1. WRITINGS TABLE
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
alter table public.writings enable row level security;

drop policy if exists "Public read published writings" on public.writings;
create policy "Public read published writings"
  on public.writings for select
  using (status = 'published' or lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org'));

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

-- Secure public Like / Dislike counter RPC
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

-- 2. SITE SETTINGS TABLE (Admin Display Name + Custom Writing Categories)
create table if not exists public.site_settings (
  id text primary key default 'default',
  admin_display_name text not null default 'Duburi Editorial',
  categories jsonb not null default '["Reflections","Stories","Tazkiyah","Qalban Shaakirah","Parenting the Nafs","Ramadan","Guidance"]'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values ('default') on conflict (id) do nothing;
alter table public.site_settings enable row level security;

drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings"
  on public.site_settings for select
  using (true);

drop policy if exists "Admin write site settings" on public.site_settings;
create policy "Admin write site settings"
  on public.site_settings for all
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org'))
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org'));

-- 3. WRITING COMMENTS TABLE (Strict Rule: Users Comment Only; Users Reply ONLY to Admin; Admin Replies to Anyone)
create table if not exists public.writing_comments (
  id text primary key,
  writing_id text not null,
  parent_id text null references public.writing_comments(id) on delete cascade,
  thread_owner_email text not null default '',
  author_email text not null,
  author_name text not null,
  author_role text not null check (author_role in ('admin', 'user')),
  body text not null check (char_length(trim(body)) >= 1 and char_length(body) <= 2000),
  created_at timestamptz not null default now()
);

create index if not exists idx_writing_comments_writing on public.writing_comments (writing_id, created_at);
alter table public.writing_comments enable row level security;

-- Everyone can read comments
drop policy if exists "Public read comments" on public.writing_comments;
create policy "Public read comments"
  on public.writing_comments for select
  using (true);

-- Helper: check if a user is allowed to reply to a given parent comment (ONLY Admin replies, in own thread or top-level admin note)
create or replace function public.can_user_reply_to_comment(p_parent_id text, p_user_email text)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1
    from public.writing_comments c
    where c.id = p_parent_id
      and c.author_role = 'admin'
      and (
        c.parent_id is null
        or lower(coalesce(c.thread_owner_email, '')) = lower(coalesce(p_user_email, ''))
      )
  );
$$;

grant execute on function public.can_user_reply_to_comment(text, text) to authenticated;

-- Admin can post any comment or reply
drop policy if exists "Admin insert comments" on public.writing_comments;
create policy "Admin insert comments"
  on public.writing_comments for insert
  to authenticated
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org')
    and author_role = 'admin'
  );

-- Signed-in readers can ONLY post top-level comments OR reply strictly to Admin
drop policy if exists "Users insert own comments or reply only to admin" on public.writing_comments;
create policy "Users insert own comments or reply only to admin"
  on public.writing_comments for insert
  to authenticated
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) <> lower('admin@duburi.org')
    and author_role = 'user'
    and lower(author_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and (
      (parent_id is null and lower(thread_owner_email) = lower(coalesce(auth.jwt() ->> 'email', '')))
      or (parent_id is not null and public.can_user_reply_to_comment(parent_id, auth.jwt() ->> 'email'))
    )
  );

-- Admin can delete any comment; readers can delete their own comments
drop policy if exists "Admin or owner delete comments" on public.writing_comments;
create policy "Admin or owner delete comments"
  on public.writing_comments for delete
  to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@duburi.org')
    or lower(author_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
