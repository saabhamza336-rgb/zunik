-- ZUNIK Supabase foundation.
-- Run this in Supabase SQL Editor on a NEW project. It does not touch the old D1 database.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  category text not null default 'For You',
  storage_path text not null,
  poster_path text,
  visibility text not null default 'public' check (visibility in ('public','unlisted','private')),
  status text not null default 'processing' check (status in ('processing','published','blocked','deleted')),
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  video_id uuid not null references public.videos(id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 120),
  details text not null default '' check (char_length(details) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists videos_public_feed_idx
  on public.videos (status, visibility, created_at desc);
create index if not exists videos_user_idx
  on public.videos (user_id, created_at desc);
create index if not exists comments_video_idx
  on public.comments (video_id, created_at desc);

-- Create a profile automatically when Supabase Auth creates an account.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  requested_username := regexp_replace(requested_username, '[^a-z0-9_]', '_', 'g');
  requested_username := left(requested_username, 20);
  if char_length(requested_username) < 3 then
    requested_username := 'user_' || left(replace(new.id::text, '-', ''), 8);
  end if;

  begin
    insert into public.profiles (id, username, display_name)
    values (new.id, requested_username, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  exception when unique_violation then
    -- If the requested username is already taken, keep signup working with a unique fallback.
    insert into public.profiles (id, username, display_name)
    values (
      new.id,
      'user_' || left(replace(new.id::text, '-', ''), 12),
      coalesce(new.raw_user_meta_data ->> 'display_name', '')
    );
  end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.reports enable row level security;

-- Profiles are readable; only the owner can edit their own profile.
drop policy if exists "Profiles are readable" on public.profiles;
create policy "Profiles are readable" on public.profiles for select using (true);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Public feed exposes only published public videos. Owners can manage their own rows.
drop policy if exists "Published public videos are readable" on public.videos;
create policy "Published public videos are readable" on public.videos for select using (status = 'published' and visibility = 'public');
drop policy if exists "Owners read own videos" on public.videos;
create policy "Owners read own videos" on public.videos for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users create own videos" on public.videos;
create policy "Users create own videos" on public.videos for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Owners update own videos" on public.videos;
create policy "Owners update own videos" on public.videos for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Owners delete own videos" on public.videos;
create policy "Owners delete own videos" on public.videos for delete to authenticated using (auth.uid() = user_id);

-- Likes, comments and follows are visible to signed-in users; writes are owner-scoped.
drop policy if exists "Authenticated users read likes" on public.likes;
create policy "Authenticated users read likes" on public.likes for select to authenticated using (true);
drop policy if exists "Users manage own likes" on public.likes;
create policy "Users manage own likes" on public.likes for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Comments are readable" on public.comments;
create policy "Comments are readable" on public.comments for select using (true);
drop policy if exists "Users add own comments" on public.comments;
create policy "Users add own comments" on public.comments for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users delete own comments" on public.comments;
create policy "Users delete own comments" on public.comments for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Authenticated users read follows" on public.follows;
create policy "Authenticated users read follows" on public.follows for select to authenticated using (true);
drop policy if exists "Users manage own follows" on public.follows;
create policy "Users manage own follows" on public.follows for all to authenticated using (auth.uid() = follower_id) with check (auth.uid() = follower_id);

-- A signed-in user can submit a report; reports are not publicly readable.
drop policy if exists "Signed-in users submit reports" on public.reports;
create policy "Signed-in users submit reports" on public.reports for insert to authenticated with check (auth.uid() = reporter_id);


-- Private video bucket. Public feed access is granted only to files referenced by
-- published/public video rows; clients should request short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'videos',
  'videos',
  false,
  104857600,
  array['video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 104857600,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Owners upload videos to own folder" on storage.objects;
create policy "Owners upload videos to own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Owners update videos in own folder" on storage.objects;
create policy "Owners update videos in own folder"
on storage.objects for update to authenticated
using (
  bucket_id = 'videos'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Owners delete videos in own folder" on storage.objects;
create policy "Owners delete videos in own folder"
on storage.objects for delete to authenticated
using (
  bucket_id = 'videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Read published public video files" on storage.objects;
create policy "Read published public video files"
on storage.objects for select
using (
  bucket_id = 'videos'
  and exists (
    select 1 from public.videos v
    where v.storage_path = name
      and v.status = 'published'
      and v.visibility = 'public'
  )
);

drop policy if exists "Owners read their own video files" on storage.objects;
create policy "Owners read their own video files"
on storage.objects for select to authenticated
using (
  bucket_id = 'videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
