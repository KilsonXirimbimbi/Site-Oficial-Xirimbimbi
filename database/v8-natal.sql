-- Lista de Natal gerida à mão. Correr depois de v7.
begin;
create table if not exists public.natal_lista(email text primary key, criado timestamptz default now());
alter table public.natal_lista enable row level security;
drop policy if exists adm on public.natal_lista;
create policy adm on public.natal_lista for all to authenticated using(xiri_e_admin()) with check(xiri_e_admin());
grant select,insert,delete on public.natal_lista to authenticated;
create or replace function public.meu_natal() returns jsonb language sql stable security definer set search_path=public as $$
 select to_jsonb(c) from cupoes c join auth.users u on u.id=auth.uid() join natal_lista n on n.email=lower(u.email)
 where c.slot='natal' and c.activo and (c.ate is null or c.ate>=current_date) $$;
revoke all on function public.meu_natal() from public, anon;
grant execute on function public.meu_natal() to authenticated;
commit;
