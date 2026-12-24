-- Permite ao membro iniciar conversa com a equipa. Correr depois de v10.
create or replace function public.equipa() returns uuid language sql stable security definer set search_path=public as
$$ select user_id from admins order by user_id limit 1 $$;
revoke all on function public.equipa() from public, anon;
grant execute on function public.equipa() to authenticated;
