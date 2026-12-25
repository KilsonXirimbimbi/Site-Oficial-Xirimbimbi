-- v11: convites que avançam sozinhos, equipa nas mensagens e histórico de respostas.
-- Correr depois de v10-vibracao.sql. Pode correr-se mais de uma vez.
begin;

-- Conta um convidado que já tem acesso pago (Hotmart ou Angola).
create or replace function public.contar_por_acesso(p_user uuid) returns void
language plpgsql security definer set search_path=public as $$
declare e text; c text;
begin
  select lower(email) into e from auth.users where id=p_user;
  select codigo into c from convites where email=e;
  if c is null then return; end if;
  if exists(select 1 from indicacoes where lower(email)=e) then return; end if;
  if exists(select 1 from journey_entitlements j where j.user_id=p_user and j.status::text='active'
            and j.source::text in('hotmart','angola_order')) then
    perform registar_indicacao(c,e,'AC-'||md5(e),true);
  end if;
end $$;
revoke all on function public.contar_por_acesso(uuid) from public, anon, authenticated;

create or replace function public.acesso_conta_convite() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.status::text='active' then
    perform contar_por_acesso(new.user_id);
  elsif new.status::text in('refunded','revoked') then
    update indicacoes set valida=false where lower(email)=(select lower(email) from auth.users where id=new.user_id);
  end if;
  return new;
exception when others then return new; -- nunca bloquear a entrega do acesso
end $$;
drop trigger if exists acesso_conta_convite on public.journey_entitlements;
create trigger acesso_conta_convite after insert or update of status on public.journey_entitlements
  for each row execute function public.acesso_conta_convite();

create or replace function public.usar_pin(p_pin text) returns boolean
language plpgsql security definer set search_path=public as $$
declare c text; e text;
begin
  select lower(email) into e from auth.users where id=auth.uid();
  select codigo into c from codigos_partilha where pin=upper(trim(p_pin)) and user_id<>auth.uid();
  if c is null or e is null then return false; end if;
  insert into convites(email,codigo) values(e,c) on conflict(email) do nothing;
  begin perform contar_por_acesso(auth.uid()); exception when others then null; end;
  return true;
end $$;
revoke all on function public.usar_pin(text) from public, anon;
grant execute on function public.usar_pin(text) to authenticated;

create or replace function public.ja_usei_codigo() returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from convites v join auth.users u on lower(u.email)=v.email where u.id=auth.uid()) $$;

create or replace function public.equipa_id() returns uuid
language sql stable security definer set search_path=public as $$
  select user_id from admins order by user_id limit 1 $$;
revoke all on function public.ja_usei_codigo(), public.equipa_id() from public, anon;
grant execute on function public.ja_usei_codigo(), public.equipa_id() to authenticated;

-- Mensagens: repor permissões
grant usage on schema public to authenticated;
grant select, insert on public.mensagens to authenticated;
grant update(lida) on public.mensagens to authenticated;
drop policy if exists ler on public.mensagens;
create policy ler on public.mensagens for select to authenticated using(auth.uid() in(de,para) or xiri_e_admin());
drop policy if exists enviar on public.mensagens;
create policy enviar on public.mensagens for insert to authenticated
  with check(de=auth.uid() and (xiri_e_admin() or xiri_destino_admin(para) or sao_amigos(de,para)));
drop policy if exists marcar on public.mensagens;
create policy marcar on public.mensagens for update to authenticated using(para=auth.uid()) with check(para=auth.uid());

-- Histórico das respostas enviadas pelo painel
create table if not exists public.respostas_enviadas(
  id bigint generated always as identity primary key, canal text not null check(canal in('email','whatsapp')),
  destino text not null, assunto text, texto text not null, contacto uuid, enviada timestamptz not null default now());
alter table public.respostas_enviadas enable row level security;
drop policy if exists adm on public.respostas_enviadas;
create policy adm on public.respostas_enviadas for select to authenticated using(xiri_e_admin());
grant select on public.respostas_enviadas to authenticated;
grant all on public.respostas_enviadas to service_role;

-- Pessoas que já tinham usado um código e compraram: contar agora
do $$ declare r record; begin
  for r in select u.id from auth.users u join convites v on v.email=lower(u.email) loop
    perform contar_por_acesso(r.id);
  end loop;
end $$;
commit;

-- Confirmação: deve aparecer OK nas quatro linhas
select 'convites' as item, case when to_regprocedure('public.contar_por_acesso(uuid)') is not null then 'OK' else 'FALTA' end as estado
union all select 'codigo na conta', case when to_regprocedure('public.ja_usei_codigo()') is not null then 'OK' else 'FALTA' end
union all select 'mensagens', case when to_regclass('public.mensagens') is not null then 'OK' else 'FALTA' end
union all select 'respostas', case when to_regclass('public.respostas_enviadas') is not null then 'OK' else 'FALTA' end;
