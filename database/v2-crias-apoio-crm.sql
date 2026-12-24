-- Correr depois de permissoes-admin.sql
begin;
alter table public.journey_support_requests add column if not exists resposta text, add column if not exists respondido_em timestamptz;
alter table public.contacts add column if not exists comportamento text;
alter table public.site_conteudo add column if not exists anterior text;
create table if not exists public.crias(user_id uuid primary key references auth.users on delete cascade, desde timestamptz default now());
alter table public.crias enable row level security;
drop policy if exists adm on public.crias;
create policy adm on public.crias for all to authenticated using(xiri_e_admin()) with check(xiri_e_admin());
grant select,insert,delete on public.crias to authenticated;
insert into public.cupoes(slot,nome,percentagem) values('cria','Cria dos Crias',20) on conflict do nothing;
create or replace function public.sou_cria() returns jsonb language sql stable security definer set search_path=public as $$
 select case when exists(select 1 from crias where user_id=auth.uid()) then jsonb_build_object('cupao',
   (select to_jsonb(c) from cupoes c where slot='cria' and activo and (ate is null or ate>=current_date))) end $$;
create or replace function public.admin_membros() returns table(user_id uuid,email text,inscrito timestamptz,codigo text,compras bigint,cria boolean)
language sql stable security definer set search_path=public as $$
 select u.id,u.email::text,u.created_at,p.codigo,
  (select count(distinct lower(i.email)) from indicacoes i where i.referrer=u.id and i.valida),
  exists(select 1 from crias c where c.user_id=u.id)
 from auth.users u left join codigos_partilha p on p.user_id=u.id where xiri_e_admin() order by u.created_at $$;
revoke all on function public.sou_cria(), public.admin_membros() from public, anon;
grant execute on function public.sou_cria(), public.admin_membros() to authenticated;
commit;
