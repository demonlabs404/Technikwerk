-- Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.diagrams (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null check (category in ('Electrical','Mechanical')),
  file_url text not null,
  file_path text not null,
  submitted_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.diagrams enable row level security;

create policy "profiles readable by owner" on public.profiles
for select to authenticated using (auth.uid() = id or exists (select 1 from public.profiles p where p.id=auth.uid() and p.is_admin));

create policy "diagrams public can read approved" on public.diagrams
for select to anon, authenticated using (status = 'approved' or (auth.uid() = submitted_by) or exists (select 1 from public.profiles p where p.id=auth.uid() and p.is_admin));

create policy "signed-in users submit pending diagrams" on public.diagrams
for insert to authenticated with check (auth.uid() = submitted_by and status = 'pending');

create policy "admins approve or remove diagrams" on public.diagrams
for update to authenticated using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.is_admin)) with check (exists (select 1 from public.profiles p where p.id=auth.uid() and p.is_admin));

create policy "admins delete diagrams" on public.diagrams
for delete to authenticated using (exists (select 1 from public.profiles p where p.id=auth.uid() and p.is_admin));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('diagrams','diagrams',true,10485760,array['image/png','image/jpeg','image/webp','application/pdf'])
on conflict (id) do update set public=true, file_size_limit=10485760, allowed_mime_types=excluded.allowed_mime_types;

create policy "authenticated users upload diagram files" on storage.objects
for insert to authenticated with check (bucket_id = 'diagrams');

create policy "public can view diagram files" on storage.objects
for select to public using (bucket_id = 'diagrams');

create policy "admins delete diagram files" on storage.objects
for delete to authenticated using (bucket_id = 'diagrams' and exists (select 1 from public.profiles p where p.id=auth.uid() and p.is_admin));

-- After the first admin has signed up using demonlabs0101@gmail.com,
-- run this query, replacing no values:
update public.profiles set is_admin = true where lower(email) = lower('demonlabs0101@gmail.com');