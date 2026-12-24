-- Amigos, mensagens, progresso, lista de espera e visitas. Correr depois de v8.
begin;
create table if not exists public.social(user_id uuid primary key references auth.users on delete cascade, nome text not null default '', partilha boolean not null default false);
create table if not exists public.progresso(user_id uuid references auth.users on delete cascade, capitulo text, primary key(user_id,capitulo));
create table if not exists public.mensagens(id bigint generated always as identity primary key, de uuid not null default auth.uid(), para uuid not null, texto text not null check(length(texto) between 1 and 2000), criada timestamptz default now(), lida boolean not null default false);
create table if not exists public.espera_cria(user_id uuid primary key default auth.uid(), criado timestamptz default now());
create table if not exists public.visitas(id bigint generated always as identity primary key, visitante text not null, pagina text not null, email text, quando timestamptz default now());
create or replace function public.sao_amigos(a uuid,b uuid) returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from convites v join auth.users u on lower(u.email)=v.email join codigos_partilha p on p.codigo=v.codigo
  where (u.id=a and p.user_id=b) or (u.id=b and p.user_id=a)) $$;
create or replace function public.xiri_destino_admin(p uuid) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from admins where user_id=p) $$;
grant execute on function public.xiri_destino_admin(uuid) to authenticated;
do $$ declare t text; begin foreach t in array array['social','progresso','mensagens','espera_cria','visitas'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('drop policy if exists adm on public.%I',t);
 execute format('create policy adm on public.%I for all to authenticated using(xiri_e_admin()) with check(xiri_e_admin())',t);
end loop; end $$;
drop policy if exists eu on public.social; create policy eu on public.social for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists eu on public.progresso; create policy eu on public.progresso for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists eu on public.espera_cria; create policy eu on public.espera_cria for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists ler on public.mensagens; create policy ler on public.mensagens for select to authenticated using(auth.uid() in(de,para));
drop policy if exists enviar on public.mensagens; create policy enviar on public.mensagens for insert to authenticated
 with check(de=auth.uid() and (sao_amigos(de,para) or xiri_destino_admin(para) or xiri_e_admin()));
drop policy if exists marcar on public.mensagens; create policy marcar on public.mensagens for update to authenticated using(para=auth.uid()) with check(para=auth.uid());
grant select,insert,update,delete on public.social,public.progresso,public.espera_cria to authenticated;
grant select,insert on public.mensagens to authenticated; grant update(lida) on public.mensagens to authenticated;
grant select on public.visitas to authenticated;
create or replace function public.amigos() returns table(id uuid,nome text,partilha boolean,capitulos bigint) language sql stable security definer set search_path=public as $$
 select u.id, coalesce(nullif(s.nome,''),'Cria'), coalesce(s.partilha,false), case when s.partilha then (select count(*) from progresso g where g.user_id=u.id) end
 from auth.users u left join social s on s.user_id=u.id where u.id<>auth.uid() and sao_amigos(auth.uid(),u.id) $$;
create or replace function public.registar_visita(p_v text,p_pagina text,p_email text default null) returns void language sql security definer set search_path=public as $$
 insert into visitas(visitante,pagina,email) values(left(p_v,40),left(p_pagina,80),lower(left(p_email,120))) $$;
revoke all on function public.amigos() from public, anon; grant execute on function public.amigos() to authenticated;
grant execute on function public.registar_visita(text,text,text), public.sao_amigos(uuid,uuid) to anon, authenticated;
drop policy if exists xiri_foto_amigos on storage.objects;
create policy xiri_foto_amigos on storage.objects for select to authenticated using(bucket_id='avatars' and
 (public.xiri_e_admin() or exists(select 1 from public.social s where s.user_id::text=(storage.foldername(name))[1] and s.partilha and public.sao_amigos(auth.uid(),s.user_id))));
commit;
