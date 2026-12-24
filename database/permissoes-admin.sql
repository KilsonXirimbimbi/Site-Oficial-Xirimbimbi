-- Permissões do administrador para: Cupões, Imagens e textos e Partilha.
-- Correr depois de cupoes-partilha.sql e site-conteudo.sql. Pode correr-se mais de uma vez.
begin;
create or replace function public.xiri_e_admin() returns boolean
language sql stable security definer set search_path=public as
$$ select exists(select 1 from public.admins where user_id=auth.uid()) $$;
revoke all on function public.xiri_e_admin() from public;
grant execute on function public.xiri_e_admin() to anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant select,insert,update,delete on public.cupoes, public.site_conteudo to authenticated;
grant select on public.site_conteudo to anon;
grant select on public.indicacoes to authenticated;
grant all on public.cupoes, public.site_conteudo, public.indicacoes, public.codigos_partilha to service_role;

drop policy if exists adm on public.cupoes;
create policy adm on public.cupoes for all to authenticated using(xiri_e_admin()) with check(xiri_e_admin());
drop policy if exists adm on public.site_conteudo;
create policy adm on public.site_conteudo for all to authenticated using(xiri_e_admin()) with check(xiri_e_admin());
drop policy if exists adm on public.indicacoes;
create policy adm on public.indicacoes for select to authenticated using(xiri_e_admin());

-- Envio de imagens
insert into storage.buckets(id,name,public) values('site-media','site-media',true)
on conflict(id) do update set public=true;
drop policy if exists xiri_media_admin on storage.objects;
create policy xiri_media_admin on storage.objects for all to authenticated
  using(bucket_id='site-media' and public.xiri_e_admin())
  with check(bucket_id='site-media' and public.xiri_e_admin());
commit;

-- Confirmar quem é administrador (o teu e-mail tem de aparecer):
select u.email from public.admins a join auth.users u on u.id=a.user_id;
