-- ============================================================================
-- Jornada do Criador — migração incremental v12.4 (Fase 2: estabilização)
-- Pré-requisitos: schema-v2.sql e jornada-expansion-v1.sql já executados.
-- Segura para repetir (idempotente). NÃO apaga dados. Executar no SQL Editor
-- do Supabase, DEPOIS de correr diagnostico-somente-leitura.sql.
-- ============================================================================
begin;

-- 1. Estado "suspenso" para acessos (suspender != revogar: é reversível e visível).
do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.journey_entitlements'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%status%'
  loop
    execute format('alter table public.journey_entitlements drop constraint %I', c);
  end loop;
  alter table public.journey_entitlements
    add constraint journey_entitlements_status_check
    check (status in ('pending','active','suspended','revoked','refunded'));
end $$;

-- 2. Perfis: o participante só pode alterar o próprio nome (não o e-mail).
revoke update on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;

-- 3. Histórico: alterações de conteúdos passam a ficar registadas (quem e quando).
drop trigger if exists audit_chapters on public.journey_chapters;
create trigger audit_chapters after insert or update or delete on public.journey_chapters
  for each row execute function public.audit_row();
drop trigger if exists audit_modules on public.journey_modules;
create trigger audit_modules after insert or update or delete on public.journey_modules
  for each row execute function public.audit_row();
drop trigger if exists audit_map_elements on public.journey_map_elements;
create trigger audit_map_elements after insert or update or delete on public.journey_map_elements
  for each row execute function public.audit_row();
drop trigger if exists audit_map_relations on public.journey_map_relations;
create trigger audit_map_relations after insert or update or delete on public.journey_map_relations
  for each row execute function public.audit_row();
drop trigger if exists audit_library on public.library_items;
create trigger audit_library after insert or update or delete on public.library_items
  for each row execute function public.audit_row();

-- 4. Segurança: o 2.º factor (aal2) passa a ser exigido NO SERVIDOR.
--    Um administrador com 2FA activo só tem poderes de administrador numa sessão
--    verificada com o código. Sem 2FA configurado continua a entrar (para o poder
--    configurar) — configurar o 2FA é a primeira tarefa do administrador.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
     and ( coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
           or not exists (select 1 from auth.mfa_factors f
                          where f.user_id = auth.uid() and f.status = 'verified') );
$$;

-- Usada pelo endpoint /api/admin/grant-access (só chave de serviço).
create or replace function public.admin_session_ok(p_user uuid, p_aal text)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.admins a where a.user_id = p_user)
     and ( coalesce(p_aal, 'aal1') = 'aal2'
           or not exists (select 1 from auth.mfa_factors f
                          where f.user_id = p_user and f.status = 'verified') );
$$;
revoke all on function public.admin_session_ok(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_session_ok(uuid, text) to service_role;

-- 5. A Série: os 4 capítulos, SÓ se ainda não existir nenhum capítulo.
--    Ficam por publicar e sem texto: o conteúdo é preenchido no painel.
insert into public.journey_chapters (title, sort, published)
select t.title, t.sort, false
from (values ('O Despertar do Criador', 10), ('Em Busca do Aliado', 20),
             ('Caça ao Tesouro', 30), ('O Regresso à Origem', 40)) as t(title, sort)
where not exists (select 1 from public.journey_chapters);

commit;
