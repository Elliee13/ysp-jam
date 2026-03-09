create extension if not exists pgcrypto;

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'app_role'
  ) then
    create type public.app_role as enum ('admin', 'chapter_head');
  end if;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  chapter_head text not null,
  contact_email text not null,
  description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role public.app_role not null default 'chapter_head',
  chapter_id uuid references public.chapters(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  image_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.volunteers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  chapter_interest text not null,
  message text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  preferred_chapter text not null,
  message text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.chapter_updates (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, role, chapter_id)
  values (
    new.id,
    new.email,
    'chapter_head',
    null
  )
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

create or replace function public.get_public_stats()
returns table (
  programs_count bigint,
  chapters_count bigint,
  volunteers_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    (select count(*) from public.programs) as programs_count,
    (select count(*) from public.chapters) as chapters_count,
    (select count(*) from public.volunteers) as volunteers_count
$$;

-- Backfill any auth users that were created before the trigger existed.
insert into public.users (id, email, role, chapter_id)
select
  auth_user.id,
  auth_user.email,
  'chapter_head'::public.app_role,
  null
from auth.users as auth_user
left join public.users as profile
  on profile.id = auth_user.id
where profile.id is null
  and auth_user.email is not null;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();

drop trigger if exists set_chapters_updated_at on public.chapters;
create trigger set_chapters_updated_at
before update on public.chapters
for each row
execute procedure public.set_updated_at();

drop trigger if exists set_programs_updated_at on public.programs;
create trigger set_programs_updated_at
before update on public.programs
for each row
execute procedure public.set_updated_at();

drop trigger if exists set_chapter_updates_updated_at on public.chapter_updates;
create trigger set_chapter_updates_updated_at
before update on public.chapter_updates
for each row
execute procedure public.set_updated_at();

insert into storage.buckets (id, name, public)
values ('program-images', 'program-images', true)
on conflict (id) do nothing;
