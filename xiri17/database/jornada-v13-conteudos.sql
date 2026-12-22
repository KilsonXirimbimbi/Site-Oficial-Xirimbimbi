-- ============================================================================
-- Xirimbimbi — migração v13: gestão de conteúdos, imagens e cartão da série
-- Pré-requisitos: schema-v2.sql, jornada-expansion-v1.sql e jornada-v12-4-migracao.sql.
-- NÃO apaga nem altera dados existentes. Segura para repetir (idempotente).
-- Executar no SQL Editor do Supabase (não é executada automaticamente).
--
-- MOTIVO   O portal já lê capítulos, módulos, mapa e biblioteca, mas o painel
--          não tinha onde os criar nem onde carregar imagens.
-- ALTERA   (1) colunas novas em capítulos e módulos; (2) tabela journey_settings
--          para o cartão da série Hotmart; (3) bucket de imagens "site-media".
-- RISCOS   O bucket é PÚBLICO para leitura (as imagens têm nome aleatório e não
--          são listáveis). Não carregues no painel imagens que não possam ser
--          vistas por quem tenha o endereço.
-- REVERSÃO ver o fim do ficheiro (comentado).
-- ============================================================================
begin;

-- 1. Capítulos: resumo curto, capa e data de actualização.
alter table public.journey_chapters
  add column if not exists summary text,
  add column if not exists cover_url text,
  add column if not exists updated_at timestamptz not null default now();
drop trigger if exists journey_chapters_touch on public.journey_chapters;
create trigger journey_chapters_touch before update on public.journey_chapters
  for each row execute function public.touch_updated_at();

-- 2. Módulos: imagem opcional.
alter table public.journey_modules
  add column if not exists image_url text;

-- 3. Definições da Jornada (cartão da série Hotmart: título, texto, imagem, ligação).
create table if not exists public.journey_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);
alter table public.journey_settings enable row level security;
drop policy if exists journey_settings_admin on public.journey_settings;
create policy journey_settings_admin on public.journey_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists journey_settings_member_read on public.journey_settings;
create policy journey_settings_member_read on public.journey_settings
  for select to authenticated using (public.has_active_access());
grant select, insert, update, delete on public.journey_settings to authenticated;
grant all on public.journey_settings to service_role;
drop trigger if exists journey_settings_touch on public.journey_settings;
create trigger journey_settings_touch before update on public.journey_settings
  for each row execute function public.touch_updated_at();

-- 4. Armazenamento de imagens (Supabase Storage).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

drop policy if exists site_media_public_read on storage.objects;
create policy site_media_public_read on storage.objects
  for select using (bucket_id = 'site-media');
drop policy if exists site_media_admin_write on storage.objects;
create policy site_media_admin_write on storage.objects
  for insert to authenticated with check (bucket_id = 'site-media' and public.is_admin());
drop policy if exists site_media_admin_update on storage.objects;
create policy site_media_admin_update on storage.objects
  for update to authenticated using (bucket_id = 'site-media' and public.is_admin());
drop policy if exists site_media_admin_delete on storage.objects;
create policy site_media_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'site-media' and public.is_admin());

commit;

-- ----------------------------------------------------------------------------
-- REVERSÃO (só se for mesmo necessário; apaga as imagens carregadas e as
-- definições da série, mas não toca em capítulos, módulos, mapa nem biblioteca):
--
--   drop policy if exists site_media_public_read on storage.objects;
--   drop policy if exists site_media_admin_write on storage.objects;
--   drop policy if exists site_media_admin_update on storage.objects;
--   drop policy if exists site_media_admin_delete on storage.objects;
--   delete from storage.objects where bucket_id = 'site-media';
--   delete from storage.buckets where id = 'site-media';
--   drop table if exists public.journey_settings;
--   alter table public.journey_modules  drop column if exists image_url;
--   alter table public.journey_chapters drop column if exists summary,
--     drop column if exists cover_url, drop column if exists updated_at;
-- ----------------------------------------------------------------------------
