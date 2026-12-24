begin;
create table if not exists public.site_conteudo(
  pagina text, tipo text check(tipo in('img','texto')), original text, novo text not null,
  primary key(pagina,tipo,original));
alter table public.site_conteudo enable row level security;
drop policy if exists ler on public.site_conteudo;
create policy ler on public.site_conteudo for select using(true);
drop policy if exists adm on public.site_conteudo;
create policy adm on public.site_conteudo for all to authenticated
 using(exists(select 1 from public.admins a where a.user_id=auth.uid()))
 with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
commit;
