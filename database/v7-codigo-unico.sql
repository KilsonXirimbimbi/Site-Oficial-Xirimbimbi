-- Um código único de 4 letras/números; gerar o cupão reinicia o saldo. Correr depois de v6.
begin;
create or replace function public.novo_codigo() returns text language plpgsql volatile security definer set search_path=public as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text;
begin
  loop
    select string_agg(substr(a,1+floor(random()*length(a))::int,1),'') into c from generate_series(1,4);
    exit when not exists(select 1 from codigos_partilha where pin=c);
  end loop;
  return c;
end $$;
revoke all on function public.novo_codigo() from public, anon, authenticated;
update public.codigos_partilha set pin=public.novo_codigo() where pin is null or pin ~ '^[0-9]{4}$';

create or replace function public.meu_desconto() returns jsonb language plpgsql security definer set search_path=public as $$
declare r codigos_partilha; n int;
begin
  if auth.uid() is null then return null; end if;
  insert into codigos_partilha(user_id,codigo,pin) values(auth.uid(),substr(md5(gen_random_uuid()::text),1,10),novo_codigo()) on conflict(user_id) do nothing;
  update codigos_partilha set pin=novo_codigo() where user_id=auth.uid() and pin is null;
  select * into r from codigos_partilha where user_id=auth.uid();
  select count(distinct lower(email)) into n from indicacoes where referrer=auth.uid() and valida and not usada;
  return jsonb_build_object('pin',r.pin,'compras',n,
    'natal',(select to_jsonb(x) from cupoes x where slot='natal' and activo and (ate is null or ate>=current_date)),
    'cupao_activo',(select to_jsonb(x) from cupoes_pessoais x where user_id=auth.uid() and not usado and expira>now() order by expira desc limit 1));
end $$;

create or replace function public.usar_pin(p_pin text) returns boolean language plpgsql security definer set search_path=public as $$
declare c text; e text;
begin
  select lower(email) into e from auth.users where id=auth.uid();
  select codigo into c from codigos_partilha where pin=upper(trim(p_pin)) and user_id<>auth.uid();
  if c is null or e is null then return false; end if;
  insert into convites(email,codigo) values(e,c) on conflict(email) do nothing;
  select codigo into c from convites where email=e;
  if exists(select 1 from orders o join contacts k on k.id=o.contact_id where lower(k.email)=e and o.payment_status='pago')
     or exists(select 1 from webhook_events w where w.event_type in('PURCHASE_APPROVED','PURCHASE_COMPLETE')
       and lower(jsonb_path_query_first(to_jsonb(w),'$.**.buyer.email')#>>'{}')=e) then
    perform registar_indicacao(c,e,'AO-'||md5(e),true); end if;
  return true;
end $$;

-- Reembolso anula a contagem; o uso do cupão já não gasta duas vezes
create or replace function public.cupao_usado() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.event_type in('PURCHASE_APPROVED','PURCHASE_COMPLETE') then
    update cupoes_pessoais set usado=true where upper(codigo)=upper(jsonb_path_query_first(to_jsonb(new),'$.**.coupon_code')#>>'{}');
  elsif new.event_type in('PURCHASE_REFUNDED','PURCHASE_CHARGEBACK') then
    update indicacoes set valida=false where lower(email)=lower(jsonb_path_query_first(to_jsonb(new),'$.**.buyer.email')#>>'{}');
  end if;
  return new;
exception when others then return new;
end $$;
grant execute on function public.gastar(uuid,int) to service_role;
commit;
