-- v13: editar/apagar mensagens próprias e desfazer amizades. Correr depois de v11.
begin;
alter table public.mensagens add column if not exists editada timestamptz;
create or replace function public.editar_mensagem(p_id bigint,p_texto text) returns void language plpgsql security definer set search_path=public as $$
begin update mensagens set texto=trim(p_texto),editada=now() where id=p_id and de=auth.uid();
 if not found then raise exception 'Sem permissão'; end if; end $$;
create or replace function public.apagar_mensagem(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin delete from mensagens where id=p_id and de=auth.uid();
 if not found then raise exception 'Sem permissão'; end if; end $$;
create table if not exists public.amizades_removidas(a uuid not null,b uuid not null,quando timestamptz default now(),primary key(a,b));
alter table public.amizades_removidas enable row level security;
create or replace function public.desfazer_amizade(p_outro uuid) returns void language sql security definer set search_path=public as $$
 insert into amizades_removidas(a,b) select least(auth.uid(),p_outro),greatest(auth.uid(),p_outro) where auth.uid() is not null on conflict do nothing $$;
create or replace function public.sao_amigos(a uuid,b uuid) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from convites v join auth.users u on lower(u.email)=v.email join codigos_partilha p on p.codigo=v.codigo
  where (u.id=a and p.user_id=b) or (u.id=b and p.user_id=a))
 and not exists(select 1 from amizades_removidas r where r.a=least($1,$2) and r.b=greatest($1,$2)) $$;
revoke all on function public.editar_mensagem(bigint,text), public.apagar_mensagem(bigint), public.desfazer_amizade(uuid) from public, anon;
grant execute on function public.editar_mensagem(bigint,text), public.apagar_mensagem(bigint), public.desfazer_amizade(uuid) to authenticated;
commit;
select 'v13' as passo, case when to_regprocedure('public.desfazer_amizade(uuid)') is not null then 'OK' else 'FALTA' end as estado;
