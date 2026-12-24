-- Cupões e partilha da série. Só acrescenta; requer a tabela public.admins.
begin;
create table if not exists public.cupoes(
  slot text primary key, nome text not null, percentagem int not null check(percentagem between 1 and 100),
  codigo text, link text, ate date, activo boolean not null default false);
insert into public.cupoes(slot,nome,percentagem) values
 ('natal','Natal',20),('nivel1','1 compra indicada',10),('nivel2','2 compras',20),
 ('nivel3','3 compras',30),('nivel4','4 compras',40),('nivel5','5 compras',50)
on conflict do nothing;
create table if not exists public.codigos_partilha(
  user_id uuid primary key references auth.users on delete cascade, codigo text unique not null);
create table if not exists public.indicacoes(
  transacao text primary key, referrer uuid not null references auth.users on delete cascade,
  email text not null, valida boolean not null default true, criada timestamptz default now());
alter table public.cupoes enable row level security;
alter table public.codigos_partilha enable row level security;
alter table public.indicacoes enable row level security;
drop policy if exists adm on public.cupoes;
create policy adm on public.cupoes for all to authenticated
  using(exists(select 1 from public.admins a where a.user_id=auth.uid()))
  with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists adm on public.indicacoes;
create policy adm on public.indicacoes for select to authenticated
  using(exists(select 1 from public.admins a where a.user_id=auth.uid()));

-- Para o perfil do membro
create or replace function public.meu_desconto() returns jsonb
language plpgsql security definer set search_path=public as $$
declare c text; n int;
begin
  if auth.uid() is null then return null; end if;
  insert into codigos_partilha values(auth.uid(),substr(md5(gen_random_uuid()::text),1,10)) on conflict(user_id) do nothing;
  select codigo into c from codigos_partilha where user_id=auth.uid();
  select count(distinct lower(email)) into n from indicacoes where referrer=auth.uid() and valida;
  return jsonb_build_object('codigo_partilha',c,'compras',n,
    'cupao',(select to_jsonb(x) from cupoes x where slot like 'nivel%' and activo and percentagem<=n*10
             and (ate is null or ate>=current_date) order by percentagem desc limit 1),
    'natal',(select to_jsonb(x) from cupoes x where slot='natal' and activo and (ate is null or ate>=current_date)));
end $$;

-- Para o webhook da Hotmart (só chave de serviço)
create or replace function public.registar_indicacao(p_codigo text,p_email text,p_transacao text,p_valida boolean)
returns void language sql security definer set search_path=public as $$
  insert into indicacoes(transacao,referrer,email,valida)
  select p_transacao,c.user_id,p_email,p_valida from codigos_partilha c join auth.users u on u.id=c.user_id
  where c.codigo=p_codigo and lower(u.email)<>lower(p_email)
  on conflict(transacao) do update set valida=excluded.valida;
$$;
revoke all on function public.meu_desconto(), public.registar_indicacao(text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.meu_desconto() to authenticated;
grant execute on function public.registar_indicacao(text,text,text,boolean) to service_role;
commit;
