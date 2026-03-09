alter table public.users enable row level security;
alter table public.programs enable row level security;
alter table public.chapters enable row level security;
alter table public.volunteers enable row level security;
alter table public.members enable row level security;
alter table public.chapter_updates enable row level security;

create or replace function public.current_user_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.users
  where id = auth.uid()
$$;

create or replace function public.current_user_chapter_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select chapter_id
  from public.users
  where id = auth.uid()
$$;

grant execute on function public.get_public_stats() to anon, authenticated;

drop policy if exists "Users can view own profile" on public.users;
create policy "Users can view own profile"
on public.users
for select
to authenticated
using (
  id = auth.uid() or public.current_user_role() = 'admin'
);

drop policy if exists "Admins can update profiles" on public.users;
create policy "Admins can update profiles"
on public.users
for update
to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

drop policy if exists "Public can read programs" on public.programs;
create policy "Public can read programs"
on public.programs
for select
to public
using (true);

drop policy if exists "Admins manage programs" on public.programs;
create policy "Admins manage programs"
on public.programs
for all
to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

drop policy if exists "Public can read chapters" on public.chapters;
create policy "Public can read chapters"
on public.chapters
for select
to public
using (true);

drop policy if exists "Admins manage chapters" on public.chapters;
create policy "Admins manage chapters"
on public.chapters
for all
to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

drop policy if exists "Chapter heads can update own chapter" on public.chapters;
create policy "Chapter heads can update own chapter"
on public.chapters
for update
to authenticated
using (
  public.current_user_role() = 'chapter_head'
  and id = public.current_user_chapter_id()
)
with check (
  public.current_user_role() = 'chapter_head'
  and id = public.current_user_chapter_id()
);

drop policy if exists "Public can submit volunteers" on public.volunteers;
create policy "Public can submit volunteers"
on public.volunteers
for insert
to public
with check (true);

drop policy if exists "Admins can read volunteers" on public.volunteers;
create policy "Admins can read volunteers"
on public.volunteers
for select
to authenticated
using (public.current_user_role() = 'admin');

drop policy if exists "Public can submit members" on public.members;
create policy "Public can submit members"
on public.members
for insert
to public
with check (true);

drop policy if exists "Admins can read members" on public.members;
create policy "Admins can read members"
on public.members
for select
to authenticated
using (public.current_user_role() = 'admin');

drop policy if exists "Admins manage chapter updates" on public.chapter_updates;
create policy "Admins manage chapter updates"
on public.chapter_updates
for all
to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

drop policy if exists "Chapter heads manage own chapter updates" on public.chapter_updates;
create policy "Chapter heads manage own chapter updates"
on public.chapter_updates
for all
to authenticated
using (
  public.current_user_role() = 'chapter_head'
  and chapter_id = public.current_user_chapter_id()
)
with check (
  public.current_user_role() = 'chapter_head'
  and chapter_id = public.current_user_chapter_id()
);

drop policy if exists "Public can view program images" on storage.objects;
create policy "Public can view program images"
on storage.objects
for select
to public
using (bucket_id = 'program-images');

drop policy if exists "Admins can upload program images" on storage.objects;
create policy "Admins can upload program images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'program-images'
  and public.current_user_role() = 'admin'
);

drop policy if exists "Admins can update program images" on storage.objects;
create policy "Admins can update program images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'program-images'
  and public.current_user_role() = 'admin'
)
with check (
  bucket_id = 'program-images'
  and public.current_user_role() = 'admin'
);

drop policy if exists "Admins can delete program images" on storage.objects;
create policy "Admins can delete program images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'program-images'
  and public.current_user_role() = 'admin'
);
