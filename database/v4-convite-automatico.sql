-- Convites automáticos em Angola e leitura para a cópia de segurança. Correr depois de v3.
begin;
create table if not exists public.convites(email text primary key, codigo text not null, criado timestamptz default now());
alter table public.convites enable row level security;
drop policy if exists adm on public.convites;
create policy adm on public.convites for select to authenticated using(xiri_e_admin());
drop policy if exists adm on public.codigos_partilha;
create policy adm on public.codigos_partilha for select to authenticated using(xiri_e_admin());
grant select on public.convites, public.codigos_partilha to authenticated;
create or replace function public.guardar_convite(p_codigo text,p_email text) returns void
language sql security definer set search_path=public as $$
 insert into convites(email,codigo) select lower(trim(p_email)),p_codigo
 where exists(select 1 from codigos_partilha where codigo=p_codigo) and p_email like '%@%' on conflict(email) do nothing $$;
grant execute on function public.guardar_convite(text,text) to anon, authenticated;

create or replace function public.contar_convite_angola() returns trigger
language plpgsql security definer set search_path=public as $$
declare e text; c text;
begin
  select lower(k.email), v.codigo into e,c from contacts k join convites v on v.email=lower(k.email) where k.id=new.contact_id;
  if c is null then return new; end if;
  if new.payment_status='pago' then perform registar_indicacao(c,e,'AO-'||md5(e),true);
  elsif new.payment_status='reembolsado' then perform registar_indicacao(c,e,'AO-'||md5(e),false); end if;
  return new;
exception when others then return new;
end $$;
drop trigger if exists contar_convite_angola on public.orders;
create trigger contar_convite_angola after insert or update of payment_status on public.orders
  for each row execute function public.contar_convite_angola();
commit;
