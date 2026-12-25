-- v14: anexos, envio em grupo, agendamento e e-mail. Correr depois do v13. Pode repetir-se.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;
alter table public.mensagens add column if not exists anexo text, add column if not exists anexo_tipo text;

create or replace function public.eh_admin() returns boolean language sql stable security definer set search_path=public as $$
 select public.xiri_e_admin() $$;

create table if not exists public.grupos(nome text primary key, membros uuid[] not null);
create table if not exists public.envios(
 id bigint generated always as identity primary key,
 autor uuid not null default auth.uid(),
 texto text not null, anexo text, anexo_tipo text,
 para uuid[] not null, quando timestamptz not null default now(),
 email boolean not null default false,
 estado text not null default 'pendente', erro text);
alter table public.grupos enable row level security;
alter table public.envios enable row level security;
drop policy if exists admin_grupos on public.grupos;
create policy admin_grupos on public.grupos for all to authenticated using (eh_admin()) with check (eh_admin());
drop policy if exists admin_envios on public.envios;
create policy admin_envios on public.envios for all to authenticated using (eh_admin()) with check (eh_admin() and autor=auth.uid());
grant select,insert,update,delete on public.grupos, public.envios to authenticated;

create or replace function public.membros_admin() returns table(id uuid,nome text,email text) language sql stable security definer set search_path=public as $$
 select u.id, coalesce(u.raw_user_meta_data->>'nome',u.raw_user_meta_data->>'name',u.email::text), u.email::text
 from auth.users u where public.eh_admin() and u.id<>auth.uid() order by 2 $$;

create or replace function public.processar_envios() returns void language plpgsql security definer set search_path=public as $$
declare e envios; chave text; lote jsonb; corpo text;
begin
 for e in select * from envios where estado='pendente' and quando<=now() for update skip locked loop
  begin
   insert into mensagens(de,para,texto,anexo,anexo_tipo)
    select e.autor,u.id,e.texto,e.anexo,e.anexo_tipo from auth.users u where u.id=any(e.para);
   update envios set estado='enviado' where id=e.id;
   if e.email then
    select decrypted_secret into chave from vault.decrypted_secrets where name='resend_key';
    if chave is null then update envios set erro='Sem chave do Resend' where id=e.id;
    else
     corpo := '<p>'||replace(replace(replace(e.texto,'&','&amp;'),'<','&lt;'),chr(10),'<br>')||'</p><p><a href="https://xirimbimbi.com/jornada/">Abrir na Jornada</a></p>';
     for lote in select jsonb_agg(j) from (
       select jsonb_build_object('from','Xirimbimbi <apoio@xirimbimbi.com>','to',jsonb_build_array(u.email),
        'subject','Tens uma nova mensagem','html',corpo) j, (row_number() over()-1)/100 g
       from auth.users u where u.id=any(e.para) and u.email is not null) t group by g loop
      perform net.http_post(url:='https://api.resend.com/emails/batch', body:=lote,
       headers:=jsonb_build_object('Authorization','Bearer '||chave,'Content-Type','application/json'));
     end loop;
    end if;
   end if;
  exception when others then update envios set estado='erro', erro=sqlerrm where id=e.id;
  end;
 end loop;
end $$;

create or replace function public.enviar_agora() returns void language plpgsql security definer set search_path=public as $$
begin if not eh_admin() then raise exception 'Sem permissão'; end if; perform processar_envios(); end $$;

revoke all on function public.processar_envios() from public, anon, authenticated;
revoke all on function public.eh_admin(), public.membros_admin(), public.enviar_agora() from public, anon;
grant execute on function public.eh_admin(), public.membros_admin(), public.enviar_agora() to authenticated;

insert into storage.buckets(id,name,public,file_size_limit) values('anexos','anexos',false,52428800)
 on conflict (id) do nothing;
drop policy if exists anexos_enviar on storage.objects;
create policy anexos_enviar on storage.objects for insert to authenticated with check (bucket_id='anexos' and public.eh_admin());
drop policy if exists anexos_ler on storage.objects;
create policy anexos_ler on storage.objects for select to authenticated using (bucket_id='anexos' and
 (public.eh_admin() or exists(select 1 from public.mensagens m where m.anexo=storage.objects.name and auth.uid() in (m.de,m.para))));
commit;
select cron.schedule('xiri-envios','* * * * *','select public.processar_envios()');
select 'v14' as passo, case when to_regprocedure('public.enviar_agora()') is not null then 'OK' else 'FALTA' end as estado;
