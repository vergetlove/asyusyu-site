-- Выполни этот SQL в Supabase → SQL Editor → New query.
create table if not exists public.site_content (
  id integer primary key check (id = 1),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content"
on public.site_content for select
to anon, authenticated
using (true);

drop policy if exists "Only signed-in admin can update site content" on public.site_content;
create policy "Only signed-in admin can update site content"
on public.site_content for all
to authenticated
using (auth.uid() is not null)
with check (auth.uid() is not null);

insert into public.site_content (id, content)
values (1, '{}'::jsonb)
on conflict (id) do nothing;

-- Фото: публичное чтение, загрузка/удаление только авторизованным пользователем.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-photos', 'site-photos', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880;

drop policy if exists "Public can view site photos" on storage.objects;
create policy "Public can view site photos"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'site-photos');

drop policy if exists "Signed-in admin can upload site photos" on storage.objects;
create policy "Signed-in admin can upload site photos"
on storage.objects for insert
to authenticated
with check (bucket_id = 'site-photos' and auth.uid() is not null);

drop policy if exists "Signed-in admin can update site photos" on storage.objects;
create policy "Signed-in admin can update site photos"
on storage.objects for update
to authenticated
using (bucket_id = 'site-photos' and auth.uid() is not null)
with check (bucket_id = 'site-photos' and auth.uid() is not null);

drop policy if exists "Signed-in admin can delete site photos" on storage.objects;
create policy "Signed-in admin can delete site photos"
on storage.objects for delete
to authenticated
using (bucket_id = 'site-photos' and auth.uid() is not null);
