create or replace function public.admin_add_cria(p_email text) returns void
language plpgsql security definer set search_path=public as $$
declare u uuid;
begin
  if not xiri_e_admin() then raise exception 'Sem permissão'; end if;
  select id into u from auth.users where lower(email)=lower(trim(p_email));
  if u is null then raise exception 'Essa pessoa ainda não tem conta'; end if;
  insert into crias(user_id) values(u) on conflict do nothing;
end $$;
revoke all on function public.admin_add_cria(text) from public, anon;
grant execute on function public.admin_add_cria(text) to authenticated;
