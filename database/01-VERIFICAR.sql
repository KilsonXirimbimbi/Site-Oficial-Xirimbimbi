-- 01. SÓ LÊ, não altera nada. Corre primeiro.
with esperadas(t) as (values ('admins'),('profiles'),('journey_entitlements'),('products'),('contacts'),('interactions'),('orders'),('dedications'),('playbook'),('journey_chapters'),('library_items'),('webhook_events'),('audit_log'),('journey_modules'),('journey_map_elements'),('journey_map_relations'),('library_favorites'),('financial_transactions')),
n as (select (select count(*) from esperadas e where to_regclass('public.'||e.t) is not null) as tabelas)
select 1 as n, 'Tabelas criadas (devem ser 18)' as o_que, (select tabelas from n)::text as resultado
union all select 2, 'Tabelas SEM protecao RLS (deve ser 0)', (select count(*) from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r' and not c.relrowsecurity)::text
union all select 3, 'Migracao v12.4 aplicada? (deve ser sim)', case when exists (select 1 from pg_proc where proname='admin_session_ok') then 'sim' else 'nao' end
union all select 4, 'Migracao expansao-v1 aplicada? (deve ser sim)', case when exists (select 1 from information_schema.columns where table_schema='public' and table_name='webhook_events' and column_name='external_reference') then 'sim' else 'nao' end
union all select 5, 'Administradores criados', case when to_regclass('public.admins') is null then 'tabela nao existe' else (xpath('/row/c/text()', query_to_xml('select count(*) as c from public.admins', false, true, '')))[1]::text end
union all select 6, 'Compras Hotmart com falha (deve ser 0)', case when to_regclass('public.webhook_events') is null then 'tabela nao existe' else (xpath('/row/c/text()', query_to_xml($q$select count(*) as c from public.webhook_events where status not in ('processado','ignorado')$q$, false, true, '')))[1]::text end
union all select 7, 'Compras Hotmart recebidas (total)', case when to_regclass('public.webhook_events') is null then 'tabela nao existe' else (xpath('/row/c/text()', query_to_xml('select count(*) as c from public.webhook_events', false, true, '')))[1]::text end
order by 1;
