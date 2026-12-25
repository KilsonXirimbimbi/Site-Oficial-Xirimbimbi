-- v51: histórico de comunicações e pedidos para não receber. Não apaga dados. Pode repetir-se.
-- Requer database/02-ATUALIZAR-TUDO.sql (is_admin, admin_session_ok, contacts).
begin;
create table if not exists public.wa_consentimentos(contacto text primary key, aceite_em timestamptz not null default now(), origem text not null);
alter table public.wa_consentimentos enable row level security;
drop policy if exists wac_admin_v51 on public.wa_consentimentos;
create policy wac_admin_v51 on public.wa_consentimentos for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.wa_consentimentos to authenticated;
grant all on public.wa_consentimentos to service_role;

create table if not exists public.comunicacoes(
  id bigint generated always as identity primary key,
  chave text, direcao text not null default 'saida' check (direcao in ('saida','entrada')),
  canal text not null check (canal in ('email','whatsapp')),
  destino_tipo text, destino_id uuid, destino text not null,
  assunto text, texto text, modelo text, anexo_nome text,
  estado text not null default 'pendente' check (estado in ('pendente','em_processamento','enviado','entregue','falhou','cancelado','recebido')),
  erro text, externo_id text, autor uuid, lido_em timestamptz, criado timestamptz not null default now(),
  unique (chave, canal, destino_id));
create unique index if not exists comunicacoes_externo_uq on public.comunicacoes(externo_id) where externo_id is not null;
create index if not exists comunicacoes_destino_idx on public.comunicacoes(destino, criado desc);
create table if not exists public.comunicacao_bloqueios(canal text not null, destino text not null, motivo text, criado timestamptz not null default now(), primary key (canal, destino));
alter table public.comunicacoes enable row level security;
alter table public.comunicacao_bloqueios enable row level security;
drop policy if exists com_admin on public.comunicacoes;
create policy com_admin on public.comunicacoes for select to authenticated using (public.is_admin());
drop policy if exists comb_admin on public.comunicacao_bloqueios;
create policy comb_admin on public.comunicacao_bloqueios for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.comunicacoes, public.comunicacao_bloqueios from anon;
grant select on public.comunicacoes to authenticated;
grant select, insert, delete on public.comunicacao_bloqueios to authenticated;
grant all on public.comunicacoes, public.comunicacao_bloqueios to service_role;
commit;
select 'v51-canais' as passo, case when to_regclass('public.comunicacoes') is not null then 'OK' else 'FALTA' end as estado;
