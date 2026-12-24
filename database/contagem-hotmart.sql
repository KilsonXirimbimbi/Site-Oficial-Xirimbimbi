-- Conta as compras partilhadas a partir dos eventos que o webhook já grava.
create or replace function public.contar_indicacao() returns trigger
language plpgsql security definer set search_path=public as $$
declare j jsonb := to_jsonb(new);
  ev text := coalesce(new.event_type,'');
  s text := jsonb_path_query_first(j,'$.**.purchase.origin.sck') #>> '{}';
  e text := jsonb_path_query_first(j,'$.**.buyer.email') #>> '{}';
  t text := jsonb_path_query_first(j,'$.**.purchase.transaction') #>> '{}';
begin
  if t is null or e is null or s is null then return new; end if;
  if ev in ('PURCHASE_APPROVED','PURCHASE_COMPLETE') then perform registar_indicacao(s,e,t,true);
  elsif ev in ('PURCHASE_REFUNDED','PURCHASE_CHARGEBACK','PURCHASE_CANCELED','PURCHASE_PROTEST') then perform registar_indicacao(s,e,t,false);
  end if;
  return new;
exception when others then return new; -- nunca bloquear o webhook
end $$;
drop trigger if exists contar_indicacao on public.webhook_events;
create trigger contar_indicacao after insert or update on public.webhook_events
  for each row execute function public.contar_indicacao();
