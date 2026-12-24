-- Registar à mão uma compra em Angola feita por convite. Correr depois de v2.
create or replace function public.indicacao_angola(p_membro uuid, p_email text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not xiri_e_admin() then raise exception 'Sem permissão'; end if;
  if exists(select 1 from auth.users where id=p_membro and lower(email)=lower(trim(p_email))) then
    raise exception 'A pessoa não pode convidar-se a si própria'; end if;
  insert into indicacoes(transacao,referrer,email)
  values('AO-'||md5(lower(trim(p_email))),p_membro,lower(trim(p_email))) on conflict(transacao) do nothing;
end $$;
revoke all on function public.indicacao_angola(uuid,text) from public, anon;
grant execute on function public.indicacao_angola(uuid,text) to authenticated;
