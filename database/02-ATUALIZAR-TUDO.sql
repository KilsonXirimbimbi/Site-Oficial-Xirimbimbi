-- 02. Cria só o que falta. Não apaga dados. Pode repetir-se. Colar TUDO e carregar em Run.
do $$
declare falta text := '';
begin
  if to_regclass('public.admins') is null then falta := falta || ' admins'; end if;
  if to_regclass('public.profiles') is null then falta := falta || ' profiles'; end if;
  if to_regclass('public.journey_entitlements') is null then falta := falta || ' journey_entitlements'; end if;
  if to_regclass('public.journey_chapters') is null then falta := falta || ' journey_chapters'; end if;
  if to_regclass('public.journey_modules') is null then falta := falta || ' journey_modules'; end if;
  if to_regclass('public.library_items') is null then falta := falta || ' library_items'; end if;
  if not exists (select 1 from pg_proc where proname = 'is_admin' and pronamespace = 'public'::regnamespace)
     or not exists (select 1 from pg_proc where proname = 'has_active_access' and pronamespace = 'public'::regnamespace)
     or not exists (select 1 from pg_proc where proname = 'touch_updated_at' and pronamespace = 'public'::regnamespace) then
    falta := falta || ' (funcoes is_admin/has_active_access/touch_updated_at)';
  end if;
  if falta <> '' then
    raise exception 'FALTA A ESTRUTURA BASE:%. Corre primeiro schema-v2.sql e jornada-expansion-v1.sql.', falta;
  end if;
end $$;

-- 1. Contactos
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text, phone text, phone_norm text, email text,
  origin text not null default 'site-contacto',
  status text not null default 'novo_lead',
  tags text[] not null default '{}',
  consent_marketing boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_contact_at timestamptz
);
alter table public.contacts add column if not exists name text;
alter table public.contacts add column if not exists phone text;
alter table public.contacts add column if not exists phone_norm text;
alter table public.contacts add column if not exists email text;
alter table public.contacts add column if not exists origin text not null default 'site-contacto';
alter table public.contacts add column if not exists status text not null default 'novo_lead';
alter table public.contacts add column if not exists tags text[] not null default '{}';
alter table public.contacts add column if not exists consent_marketing boolean not null default false;
alter table public.contacts add column if not exists created_at timestamptz not null default now();
alter table public.contacts add column if not exists updated_at timestamptz not null default now();
alter table public.contacts add column if not exists last_contact_at timestamptz;
create unique index if not exists contacts_phone_norm_uq on public.contacts(phone_norm) where phone_norm is not null;
create index if not exists contacts_status_idx on public.contacts(status);

create table if not exists public.interactions (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  channel text not null default 'site' check (channel in ('whatsapp','site','email','telefone','nota')),
  direction text not null default 'entrada' check (direction in ('entrada','saida','nota')),
  body text not null check (char_length(body) between 1 and 4000),
  author uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists interactions_contact_idx on public.interactions(contact_id, created_at desc);
alter table public.contacts enable row level security;
alter table public.interactions enable row level security;
grant all on public.contacts, public.interactions to service_role;
grant select, insert, update, delete on public.contacts, public.interactions to authenticated;
drop policy if exists contacts_admin on public.contacts;
create policy contacts_admin on public.contacts for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists interactions_admin on public.interactions;
create policy interactions_admin on public.interactions for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 2. Acessos
create or replace function public.admin_find_user(p_email text)
returns uuid language sql stable security definer set search_path = public, auth as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;
revoke all on function public.admin_find_user(text) from public, anon, authenticated;
grant execute on function public.admin_find_user(text) to service_role;
create or replace function public.admin_session_ok(p_user uuid, p_aal text)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.admins a where a.user_id = p_user)
     and ( coalesce(p_aal, 'aal1') = 'aal2'
           or not exists (select 1 from auth.mfa_factors f where f.user_id = p_user and f.status = 'verified') );
$$;
revoke all on function public.admin_session_ok(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_session_ok(uuid, text) to service_role;
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.journey_entitlements'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%status%'
  loop execute format('alter table public.journey_entitlements drop constraint %I', c); end loop;
  alter table public.journey_entitlements add constraint journey_entitlements_status_check
    check (status in ('pending','active','suspended','revoked','refunded'));
end $$;

-- 3. Conteudos da Jornada
alter table public.journey_chapters add column if not exists summary text;
alter table public.journey_chapters add column if not exists cover_url text;
alter table public.journey_chapters add column if not exists updated_at timestamptz not null default now();
drop trigger if exists journey_chapters_touch on public.journey_chapters;
create trigger journey_chapters_touch before update on public.journey_chapters for each row execute function public.touch_updated_at();
alter table public.journey_modules add column if not exists image_url text;
create table if not exists public.journey_settings (
  key text primary key, value text, updated_at timestamptz not null default now()
);
alter table public.journey_settings enable row level security;
drop policy if exists journey_settings_admin on public.journey_settings;
create policy journey_settings_admin on public.journey_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists journey_settings_member_read on public.journey_settings;
create policy journey_settings_member_read on public.journey_settings for select to authenticated using (public.has_active_access());
grant select, insert, update, delete on public.journey_settings to authenticated;
grant all on public.journey_settings to service_role;
drop trigger if exists journey_settings_touch on public.journey_settings;
create trigger journey_settings_touch before update on public.journey_settings for each row execute function public.touch_updated_at();
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;
drop policy if exists site_media_public_read on storage.objects;
create policy site_media_public_read on storage.objects for select using (bucket_id = 'site-media');
drop policy if exists site_media_admin_write on storage.objects;
create policy site_media_admin_write on storage.objects for insert to authenticated with check (bucket_id = 'site-media' and public.is_admin());
drop policy if exists site_media_admin_update on storage.objects;
create policy site_media_admin_update on storage.objects for update to authenticated using (bucket_id = 'site-media' and public.is_admin());
drop policy if exists site_media_admin_delete on storage.objects;
create policy site_media_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'site-media' and public.is_admin());

-- 4. Limite de pedidos
create table if not exists public.rate_limits (
  key text primary key, window_start timestamptz not null default now(), hits int not null default 0
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;
create or replace function public.rate_limit_hit(p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end,
    hits         = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end
  returning hits into v_hits;
  if random() < 0.02 then delete from public.rate_limits where window_start < now() - interval '1 day'; end if;
  return v_hits <= p_limit;
end $$;
revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;

-- 5. Uma sessao por conta
create table if not exists public.sessoes_activas(user_id uuid primary key references auth.users(id) on delete cascade, session_id uuid not null, iniciada timestamptz not null);
alter table public.sessoes_activas enable row level security;
create or replace function public.registar_sessao() returns boolean language plpgsql security definer set search_path='' as $$
declare sid uuid := (auth.jwt()->>'session_id')::uuid;
begin
  insert into public.sessoes_activas select s.user_id, s.id, s.created_at from auth.sessions s where s.id=sid and s.user_id=auth.uid()
  on conflict (user_id) do update set session_id=excluded.session_id, iniciada=excluded.iniciada where excluded.iniciada>public.sessoes_activas.iniciada;
  return exists(select 1 from public.sessoes_activas where user_id=auth.uid() and session_id=sid);
end $$;
create or replace function public.sessao_valida() returns boolean language sql stable security definer set search_path='' as $$
  select not exists(select 1 from public.sessoes_activas where user_id=auth.uid() and session_id is distinct from (auth.jwt()->>'session_id')::uuid) $$;
revoke all on function public.registar_sessao(), public.sessao_valida() from public, anon;
grant execute on function public.registar_sessao(), public.sessao_valida() to authenticated;
do $$ declare t text; begin
  foreach t in array array['journey_chapters','journey_modules','journey_resources','journey_map_elements','journey_map_relations','journey_settings','library_items','journey_entitlements'] loop
    if to_regclass('public.'||t) is not null then
      execute format('drop policy if exists sessao_unica on public.%I',t);
      execute format('create policy sessao_unica on public.%I as restrictive for all to authenticated using (public.sessao_valida()) with check (public.sessao_valida())',t);
    end if;
  end loop;
end $$;
alter table public.journey_chapters add column if not exists season int not null default 1;
alter table public.journey_chapters add column if not exists hotmart_url text;

-- 6. Pedidos de apoio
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
grant select, insert, update on public.journey_support_requests to authenticated;
grant all on public.journey_support_requests to service_role;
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

-- 7. Portfolio
create table if not exists public.portfolio_items (
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(title) between 2 and 160),
 category text not null default 'design',
 description text, image_url text, image_alt text, link_url text,
 sort integer not null default 0,
 published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists portfolio_items_sort_idx on public.portfolio_items(published,sort,created_at desc);
alter table public.portfolio_items enable row level security;
grant select on public.portfolio_items to anon;
grant select, insert, update, delete on public.portfolio_items to authenticated;
grant all on public.portfolio_items to service_role;
drop policy if exists portfolio_public_read on public.portfolio_items;
create policy portfolio_public_read on public.portfolio_items for select to anon,authenticated using (published=true or exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists portfolio_admin_insert on public.portfolio_items;
create policy portfolio_admin_insert on public.portfolio_items for insert to authenticated with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists portfolio_admin_update on public.portfolio_items;
create policy portfolio_admin_update on public.portfolio_items for update to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid())) with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists portfolio_admin_delete on public.portfolio_items;
create policy portfolio_admin_delete on public.portfolio_items for delete to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid()));
alter table public.portfolio_items add column if not exists gallery_images jsonb not null default '[]'::jsonb;
alter table public.journey_chapters add column if not exists roadmap_url text, add column if not exists map_image_url text;
alter table public.portfolio_items drop constraint if exists portfolio_gallery_images_is_array;
alter table public.portfolio_items add constraint portfolio_gallery_images_is_array check (jsonb_typeof(gallery_images) = 'array');

-- RESULTADO: todas as linhas devem dizer OK.
select t as item, case when to_regclass('public.'||t) is null then 'FALTA' else 'OK' end as estado
from unnest(array['admins','contacts','interactions','rate_limits','journey_settings','journey_chapters','sessoes_activas','journey_support_requests','portfolio_items']) t;
