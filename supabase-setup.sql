-- Oddzielna baza treści dla strony SoftMC.
-- Uruchom jednorazowo w Supabase SQL Editor.
-- Klucz anon służy wyłącznie do odczytu publicznych treści.
-- Każdy zapis i upload wymaga konta z allowlisty softmc_admins.

create extension if not exists pgcrypto;

create table if not exists public.softmc_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.softmc_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 90),
  body text not null check (char_length(body) between 1 and 1200),
  category text not null default 'Aktualizacja'
    check (category in ('Ważne', 'Aktualizacja', 'Wydarzenie', 'Nowość')),
  published boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.softmc_gallery (
  id uuid primary key default gen_random_uuid(),
  image_path text not null unique check (char_length(image_path) between 1 and 180),
  caption text not null default '' check (char_length(caption) <= 100),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create index if not exists softmc_announcements_public_created_idx
  on public.softmc_announcements (published, created_at desc);
create index if not exists softmc_gallery_created_idx
  on public.softmc_gallery (created_at desc);

create or replace function public.softmc_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.jwt() ->> 'aal') = 'aal2'
    and exists (
      select 1
      from public.softmc_admins
      where user_id = (select auth.uid())
    );
$$;

revoke all on function public.softmc_is_admin() from public, anon;
grant execute on function public.softmc_is_admin() to authenticated;

alter table public.softmc_admins enable row level security;
alter table public.softmc_announcements enable row level security;
alter table public.softmc_gallery enable row level security;

drop policy if exists "softmc admins can check own membership" on public.softmc_admins;
create policy "softmc admins can check own membership"
  on public.softmc_admins for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "public can read published SoftMC announcements" on public.softmc_announcements;
create policy "public can read published SoftMC announcements"
  on public.softmc_announcements for select to anon, authenticated
  using (published = true);

drop policy if exists "SoftMC admins can read all announcements" on public.softmc_announcements;
create policy "SoftMC admins can read all announcements"
  on public.softmc_announcements for select to authenticated
  using (public.softmc_is_admin());

drop policy if exists "SoftMC admins can create announcements" on public.softmc_announcements;
create policy "SoftMC admins can create announcements"
  on public.softmc_announcements for insert to authenticated
  with check (public.softmc_is_admin() and created_by = (select auth.uid()));

drop policy if exists "SoftMC admins can update announcements" on public.softmc_announcements;
create policy "SoftMC admins can update announcements"
  on public.softmc_announcements for update to authenticated
  using (public.softmc_is_admin())
  with check (public.softmc_is_admin());

drop policy if exists "SoftMC admins can delete announcements" on public.softmc_announcements;
create policy "SoftMC admins can delete announcements"
  on public.softmc_announcements for delete to authenticated
  using (public.softmc_is_admin());

drop policy if exists "public can read SoftMC gallery records" on public.softmc_gallery;
create policy "public can read SoftMC gallery records"
  on public.softmc_gallery for select to anon, authenticated
  using (true);

drop policy if exists "SoftMC admins can add gallery records" on public.softmc_gallery;
create policy "SoftMC admins can add gallery records"
  on public.softmc_gallery for insert to authenticated
  with check (public.softmc_is_admin() and created_by = (select auth.uid()));

drop policy if exists "SoftMC admins can delete gallery records" on public.softmc_gallery;
create policy "SoftMC admins can delete gallery records"
  on public.softmc_gallery for delete to authenticated
  using (public.softmc_is_admin());

grant select on public.softmc_announcements, public.softmc_gallery to anon, authenticated;
grant insert, update, delete on public.softmc_announcements to authenticated;
grant insert, delete on public.softmc_gallery to authenticated;
grant select on public.softmc_admins to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'softmc-gallery',
  'softmc-gallery',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public can view SoftMC gallery images" on storage.objects;
create policy "public can view SoftMC gallery images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'softmc-gallery');

drop policy if exists "SoftMC admins can upload gallery images" on storage.objects;
create policy "SoftMC admins can upload gallery images"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'softmc-gallery' and public.softmc_is_admin());

drop policy if exists "SoftMC admins can delete gallery images" on storage.objects;
create policy "SoftMC admins can delete gallery images"
  on storage.objects for delete to authenticated
  using (bucket_id = 'softmc-gallery' and public.softmc_is_admin());
