-- Migração isolada e não destrutiva para o formulário Fale Comigo.
-- Executar APENAS se contacts/interactions ainda não existirem.
-- Não executar schema-v2.sql nem jornada-schema.sql.
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text,
  phone text,
  phone_norm text,
  email text,
  origin text not null default 'site-contacto',
  status text not null default 'novo_lead',
  tags text[] not null default '{}',
  consent_marketing boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_contact_at timestamptz
);
create unique index if not exists contacts_phone_norm_uq on public.contacts(phone_norm) where phone_norm is not null;
create index if not exists contacts_status_idx on public.contacts(status);
create table if not exists public.interactions (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  channel text not null default 'site' check (channel in ('whatsapp','site','email','telefone','nota')),
  direction text not null default 'entrada' check (direction in ('entrada','saida','nota')),
  body text not null check (char_length(body) between 1 and 4000),
  author uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists interactions_contact_idx on public.interactions(contact_id, created_at desc);
alter table public.contacts enable row level security;
alter table public.interactions enable row level security;
grant all on public.contacts, public.interactions to service_role;
grant select, insert, update, delete on public.contacts, public.interactions to authenticated;
drop policy if exists contacts_admin on public.contacts;
create policy contacts_admin on public.contacts for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists interactions_admin on public.interactions;
create policy interactions_admin on public.interactions for all to authenticated using (public.is_admin()) with check (public.is_admin());
select 'contacts' as verified_table, to_regclass('public.contacts') is not null as exists
union all select 'interactions', to_regclass('public.interactions') is not null;
