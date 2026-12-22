-- ============================================================================
--  XIRIMBIMBI  —  ATUALIZAR-TUDO.sql
--  UM ÚNICO ficheiro para pôr a base de dados em ordem. Corre-o inteiro, de uma vez.
--
--  - NÃO apaga dados nem tabelas. Podes corrê-lo mais do que uma vez sem problema.
--  - Cria só o que falta: formulário "Falar comigo" (contactos), acessos manuais,
--    conteúdos da Jornada com imagens, cartão da série, protecção contra abuso.
--  - No fim mostra uma tabela com OK / FALTA. Se tudo disser OK, está feito.
--
--  COMO CORRER (passo a passo no ficheiro GUIA-CONFIGURACAO.md, secção 1):
--    Supabase > o teu projecto > SQL Editor > New query > colar tudo > Run.
-- ============================================================================

-- 0. Verificação prévia: se faltar a estrutura base, pára com uma mensagem clara.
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
    falta := falta || ' (funções is_admin/has_active_access/touch_updated_at)';
  end if;
  if falta <> '' then
    raise exception 'FALTA A ESTRUTURA BASE:%. Corre primeiro database/schema-v2.sql e depois database/jornada-expansion-v1.sql (por esta ordem) e volta a correr este ficheiro.', falta;
  end if;
end $$;

-- 1. Formulário "Falar comigo": contactos e mensagens ------------------------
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
-- se a tabela já existia com menos colunas, acrescenta as que o formulário usa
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

-- 2. Acessos manuais e verificação de administrador no servidor --------------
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

-- estado "suspenso" nos acessos (reversível)
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.journey_entitlements'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%status%'
  loop execute format('alter table public.journey_entitlements drop constraint %I', c); end loop;
  alter table public.journey_entitlements add constraint journey_entitlements_status_check
    check (status in ('pending','active','suspended','revoked','refunded'));
end $$;

-- 3. Conteúdos da Jornada: resumo, capa, imagens, cartão da série ------------
alter table public.journey_chapters add column if not exists summary text;
alter table public.journey_chapters add column if not exists cover_url text;
alter table public.journey_chapters add column if not exists updated_at timestamptz not null default now();
drop trigger if exists journey_chapters_touch on public.journey_chapters;
create trigger journey_chapters_touch before update on public.journey_chapters
  for each row execute function public.touch_updated_at();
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
create trigger journey_settings_touch before update on public.journey_settings
  for each row execute function public.touch_updated_at();

-- armazenamento de imagens (bucket público só para leitura; só o administrador escreve)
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

-- 4. Protecção contra abuso: limite de pedidos (formulário, recuperação, acessos)
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits int not null default 0
);
alter table public.rate_limits enable row level security;   -- sem políticas: só a chave de serviço acede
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

-- 5. RESULTADO: tudo tem de dizer OK ------------------------------------------
select item, case when ok then 'OK' else 'FALTA' end as estado
from (values
  ('Formulário: tabela contacts',            to_regclass('public.contacts') is not null),
  ('Formulário: tabela interactions',        to_regclass('public.interactions') is not null),
  ('Formulário: coluna phone_norm',          exists (select 1 from information_schema.columns where table_schema='public' and table_name='contacts' and column_name='phone_norm')),
  ('Acessos: função admin_session_ok',       exists (select 1 from pg_proc where proname='admin_session_ok' and pronamespace='public'::regnamespace)),
  ('Acessos: função admin_find_user',        exists (select 1 from pg_proc where proname='admin_find_user' and pronamespace='public'::regnamespace)),
  ('Acessos: estado suspenso',               exists (select 1 from pg_constraint where conrelid='public.journey_entitlements'::regclass and pg_get_constraintdef(oid) like '%suspended%')),
  ('Conteúdos: resumo e capa dos capítulos', exists (select 1 from information_schema.columns where table_schema='public' and table_name='journey_chapters' and column_name='cover_url')),
  ('Conteúdos: imagem dos módulos',          exists (select 1 from information_schema.columns where table_schema='public' and table_name='journey_modules' and column_name='image_url')),
  ('Conteúdos: cartão da série',             to_regclass('public.journey_settings') is not null),
  ('Imagens: bucket site-media',             exists (select 1 from storage.buckets where id='site-media')),
  ('Segurança: limite de pedidos',           exists (select 1 from pg_proc where proname='rate_limit_hit' and pronamespace='public'::regnamespace))
) as t(item, ok)
order by ok, item;

-- ----------------------------------------------------------------------------
-- REVERSÃO (raramente necessária; não toca em capítulos, mapa, biblioteca nem acessos):
--   drop function if exists public.rate_limit_hit(text,int,int);  drop table if exists public.rate_limits;
--   drop table if exists public.journey_settings;
--   alter table public.journey_modules drop column if exists image_url;
--   alter table public.journey_chapters drop column if exists summary, drop column if exists cover_url;
--   drop policy if exists site_media_public_read on storage.objects;  (e as outras 3 site_media_*)
-- Os contactos e a função admin_session_ok não devem ser removidos: o site e o painel dependem deles.
-- ----------------------------------------------------------------------------
