-- Uma sessão por conta: o último início de sessão fica, os anteriores saem.
create table if not exists public.sessoes_activas(user_id uuid primary key references auth.users(id) on delete cascade, session_id uuid not null, iniciada timestamptz not null);
alter table public.sessoes_activas enable row level security;
create or replace function public.registar_sessao() returns boolean language plpgsql security definer set search_path='' as $$
declare sid uuid := (auth.jwt()->>'session_id')::uuid;
begin
  insert into public.sessoes_activas select s.user_id, s.id, s.created_at from auth.sessions s where s.id=sid and s.user_id=auth.uid()
  on conflict (user_id) do update set session_id=excluded.session_id, iniciada=excluded.iniciada where excluded.iniciada>public.sessoes_activas.iniciada;
  return exists(select 1 from public.sessoes_activas where user_id=auth.uid() and session_id=sid);
end $$;
create or replace function public.sessao_valida() returns boolean language sql stable security definer set search_path='' as $$
  select not exists(select 1 from public.sessoes_activas where user_id=auth.uid() and session_id is distinct from (auth.jwt()->>'session_id')::uuid) $$;
revoke all on function public.registar_sessao(), public.sessao_valida() from public, anon;
grant execute on function public.registar_sessao(), public.sessao_valida() to authenticated;
do $$ declare t text; begin
  foreach t in array array['journey_chapters','journey_modules','journey_resources','journey_map_elements','journey_map_relations','journey_settings','library_items','journey_entitlements'] loop
    if to_regclass('public.'||t) is not null then
      execute format('drop policy if exists sessao_unica on public.%I',t);
      execute format('create policy sessao_unica on public.%I as restrictive for all to authenticated using (public.sessao_valida()) with check (public.sessao_valida())',t);
    end if;
  end loop;
end $$;
