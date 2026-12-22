-- ============================================================================
-- DIAGNÓSTICO SOMENTE DE LEITURA — não altera nada. Seguro para correr a
-- qualquer momento no SQL Editor do Supabase. Copia o resultado de cada
-- separador e envia-o para saberes/sabermos o estado real da instalação.
-- ============================================================================

-- 1. Tabelas esperadas (existe = true) e RLS activa
with esperadas(t) as (values
 ('admins'),('profiles'),('journey_entitlements'),('products'),('contacts'),('interactions'),
 ('orders'),('dedications'),('playbook'),('journey_chapters'),('library_items'),('webhook_events'),
 ('audit_log'),('journey_modules'),('journey_map_elements'),('journey_map_relations'),
 ('library_favorites'),('financial_transactions'))
select e.t as tabela,
       (c.oid is not null) as existe,
       coalesce(c.relrowsecurity, false) as rls_activa,
       (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=e.t) as n_politicas
from esperadas e
left join pg_class c on c.relname = e.t and c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
order by existe, e.t;

-- 2. Funções esperadas
select f as funcao, exists (select 1 from pg_proc p where p.pronamespace='public'::regnamespace and p.proname=f) as existe
from unnest(array['is_admin','has_active_access','handle_new_user','register_site_contact','admin_find_user',
                  'audit_row','touch_updated_at','validate_journey_map_relation','admin_session_ok']) f
order by existe, f;

-- 3. Marcadores de migração (true = já aplicado)
select 'expansao-v1: webhook_events.external_reference' as marcador,
       exists (select 1 from information_schema.columns where table_schema='public' and table_name='webhook_events' and column_name='external_reference') as aplicado
union all select 'v12.4: estado suspended em journey_entitlements',
       exists (select 1 from pg_constraint where conrelid = to_regclass('public.journey_entitlements') and pg_get_constraintdef(oid) like '%suspended%')
union all select 'v12.4: funcao admin_session_ok',
       exists (select 1 from pg_proc where proname='admin_session_ok')
union all select 'trigger on_auth_user_created',
       exists (select 1 from pg_trigger where tgname='on_auth_user_created');

-- 4. Contagens (NULL = a tabela não existe; detecta instalação parcial)
select t as tabela,
       case when to_regclass('public.'||t) is null then null
            else (xpath('/row/c/text()', query_to_xml('select count(*) as c from public.'||quote_ident(t), false, true, '')))[1]::text::int end as linhas
from unnest(array['admins','profiles','journey_entitlements','products','journey_chapters','webhook_events']) t;

-- 5. Webhooks que ficaram por resolver (não falha se a tabela não existir)
select case when to_regclass('public.webhook_events') is null then 'tabela webhook_events não existe'
            else query_to_xml($q$select event_id, event_type, status, detail, received_at from public.webhook_events
                 where status not in ('processado','ignorado') order by received_at desc limit 50$q$, false, true, '')::text
       end as eventos_por_resolver;

-- 6. Permissões perigosas: o papel "anon" não deve ter nenhuma permissão em tabelas
select table_name, privilege_type from information_schema.role_table_grants
where grantee = 'anon' and table_schema = 'public';

-- 7. Tabelas em "public" sem RLS (deve devolver 0 linhas)
select c.relname as tabela_sem_rls from pg_class c
where c.relnamespace='public'::regnamespace and c.relkind='r' and not c.relrowsecurity;
