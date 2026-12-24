-- PIN de 4 dígitos e saldo de desconto que se gasta. Correr depois de v4.
begin;
alter table public.codigos_partilha add column if not exists pin text unique;
alter table public.indicacoes add column if not exists usada boolean not null default false;
create table if not exists public.cupoes_pessoais(
  codigo text primary key, user_id uuid not null references auth.users on delete cascade,
  percentagem int not null, expira timestamptz not null, usado boolean not null default false);
alter table public.cupoes_pessoais enable row level security;
drop policy if exists adm on public.cupoes_pessoais;
create policy adm on public.cupoes_pessoais for select to authenticated using(xiri_e_admin());
grant select on public.cupoes_pessoais to authenticated; grant all on public.cupoes_pessoais to service_role;

create or replace function public.meu_desconto() returns jsonb language plpgsql security definer set search_path=public as $$
declare r codigos_partilha; p text; n int;
begin
  if auth.uid() is null then return null; end if;
  insert into codigos_partilha(user_id,codigo) values(auth.uid(),substr(md5(gen_random_uuid()::text),1,10)) on conflict(user_id) do nothing;
  select * into r from codigos_partilha where user_id=auth.uid();
  while r.pin is null loop
    p := lpad(floor(random()*10000)::int::text,4,'0');
    begin update codigos_partilha set pin=p where user_id=auth.uid() and not exists(select 1 from codigos_partilha where pin=p); exception when unique_violation then null; end;
    select * into r from codigos_partilha where user_id=auth.uid();
  end loop;
  select count(distinct lower(email)) into n from indicacoes where referrer=auth.uid() and valida and not usada;
  return jsonb_build_object('codigo_partilha',r.codigo,'pin',r.pin,'compras',n,'cupao',null,
    'natal',(select to_jsonb(x) from cupoes x where slot='natal' and activo and (ate is null or ate>=current_date)));
end $$;

create or replace function public.usar_pin(p_pin text) returns boolean language plpgsql security definer set search_path=public as $$
declare c text; e text;
begin
  select lower(email) into e from auth.users where id=auth.uid();
  select codigo into c from codigos_partilha where pin=p_pin and user_id<>auth.uid();
  if c is null or e is null then return false; end if;
  insert into convites(email,codigo) values(e,c) on conflict(email) do nothing;
  select codigo into c from convites where email=e;
  if exists(select 1 from orders o join contacts k on k.id=o.contact_id where lower(k.email)=e and o.payment_status='pago') then
    perform registar_indicacao(c,e,'AO-'||md5(e),true); end if;
  return true;
end $$;

create or replace function public.gastar(p_user uuid,p_n int) returns void language sql security definer set search_path=public as $$
 update indicacoes set usada=true where transacao in(select transacao from indicacoes where referrer=p_user and valida and not usada order by criada limit p_n) $$;
create or replace function public.admin_usar_desconto(p_user uuid) returns void language plpgsql security definer set search_path=public as $$
begin if not xiri_e_admin() then raise exception 'Sem permissão'; end if; perform gastar(p_user,5); end $$;

create or replace function public.cupao_usado() returns trigger language plpgsql security definer set search_path=public as $$
declare r cupoes_pessoais;
begin
  if new.event_type in('PURCHASE_APPROVED','PURCHASE_COMPLETE') then
    update cupoes_pessoais set usado=true where not usado and upper(codigo)=upper(jsonb_path_query_first(to_jsonb(new),'$.**.coupon_code')#>>'{}') returning * into r;
    if found then perform gastar(r.user_id,r.percentagem/10); end if;
  end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists cupao_usado on public.webhook_events;
create trigger cupao_usado after insert or update on public.webhook_events for each row execute function public.cupao_usado();
revoke all on function public.gastar(uuid,int), public.usar_pin(text), public.admin_usar_desconto(uuid) from public, anon, authenticated;
grant execute on function public.usar_pin(text), public.admin_usar_desconto(uuid) to authenticated;
commit;
