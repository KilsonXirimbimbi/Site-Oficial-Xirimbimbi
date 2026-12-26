-- Envio do cupão de Natal por e-mail. Correr depois de v8 e v11. Pode correr mais de uma vez.
begin;
alter table public.natal_lista add column if not exists enviado_em timestamptz;
alter table public.natal_lista add column if not exists falha text;
grant select,insert,update,delete on public.natal_lista to authenticated;
grant all on public.natal_lista to service_role;
notify pgrst, 'reload schema';
commit;
select 'natal por e-mail' as item, case when count(*)=2 then 'OK' else 'FALTA' end as estado
from information_schema.columns where table_schema='public' and table_name='natal_lista' and column_name in('enviado_em','falha');
