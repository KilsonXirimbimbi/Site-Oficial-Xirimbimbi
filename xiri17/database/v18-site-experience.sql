-- Xirimbimbi v18: pedidos de apoio/reclamação com anexos privados.
-- Executar uma vez no Supabase SQL Editor depois de guardar backup.
create table if not exists public.journey_support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  subject text not null check (char_length(subject) between 3 and 140),
  message text not null check (char_length(message) between 10 and 5000),
  attachment_path text,
  status text not null default 'novo' check (status in ('novo','em_analise','resolvido','arquivado')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists journey_support_requests_created_idx on public.journey_support_requests(created_at desc);
create index if not exists journey_support_requests_user_idx on public.journey_support_requests(user_id,created_at desc);
alter table public.journey_support_requests enable row level security;
drop policy if exists support_owner_read on public.journey_support_requests;
create policy support_owner_read on public.journey_support_requests for select to authenticated using (auth.uid()=user_id);
drop policy if exists support_owner_insert on public.journey_support_requests;
create policy support_owner_insert on public.journey_support_requests for insert to authenticated with check (auth.uid()=user_id and status='novo' and admin_note is null);
drop policy if exists support_admin_read on public.journey_support_requests;
create policy support_admin_read on public.journey_support_requests for select to authenticated using (exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists support_admin_update on public.journey_support_requests;
create policy support_admin_update on public.journey_support_requests for update to authenticated using (exists(select 1 from public.admins a where a.user_id=auth.uid())) with check (exists(select 1 from public.admins a where a.user_id=auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('support-attachments','support-attachments',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists support_files_owner_insert on storage.objects;
create policy support_files_owner_insert on storage.objects for insert to authenticated with check (bucket_id='support-attachments' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists support_files_owner_read on storage.objects;
create policy support_files_owner_read on storage.objects for select to authenticated using (bucket_id='support-attachments' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists support_files_admin_read on storage.objects;
create policy support_files_admin_read on storage.objects for select to authenticated using (bucket_id='support-attachments' and exists(select 1 from public.admins a where a.user_id=auth.uid()));

-- Portfólio público de Design, editável no painel sem tocar no HTML.
create table if not exists public.portfolio_items (
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(title) between 2 and 160),
 category text not null default 'design',
 description text,
 image_url text,
 image_alt text,
 link_url text,
 sort integer not null default 0,
 published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists portfolio_items_sort_idx on public.portfolio_items(published,sort,created_at desc);
alter table public.portfolio_items enable row level security;
drop policy if exists portfolio_public_read on public.portfolio_items;
create policy portfolio_public_read on public.portfolio_items for select to anon,authenticated using (published=true or exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists portfolio_admin_insert on public.portfolio_items;
create policy portfolio_admin_insert on public.portfolio_items for insert to authenticated with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists portfolio_admin_update on public.portfolio_items;
create policy portfolio_admin_update on public.portfolio_items for update to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid())) with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists portfolio_admin_delete on public.portfolio_items;
create policy portfolio_admin_delete on public.portfolio_items for delete to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid()));
