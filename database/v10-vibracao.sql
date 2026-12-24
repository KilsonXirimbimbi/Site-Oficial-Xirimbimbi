-- Vibração entre amigos. Correr depois de v9.
begin;
create table if not exists public.vibracoes(id bigint generated always as identity primary key, de uuid not null default auth.uid(), para uuid not null, criada timestamptz default now(), vista boolean not null default false);
alter table public.vibracoes enable row level security;
drop policy if exists ler on public.vibracoes; create policy ler on public.vibracoes for select to authenticated using(auth.uid() in(de,para) or xiri_e_admin());
drop policy if exists enviar on public.vibracoes; create policy enviar on public.vibracoes for insert to authenticated with check(de=auth.uid() and (sao_amigos(de,para) or xiri_e_admin()));
drop policy if exists marcar on public.vibracoes; create policy marcar on public.vibracoes for update to authenticated using(para=auth.uid()) with check(para=auth.uid());
grant select,insert on public.vibracoes to authenticated; grant update(vista) on public.vibracoes to authenticated;
commit;
