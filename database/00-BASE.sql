-- 00. BASE INICIAL (reconstruída a partir do código do site v27).
-- Corre SÓ se o 01-VERIFICAR mostrar menos de 18 tabelas. Não apaga nada.
begin;
do $$ begin
  if (select count(*) from unnest(array['admins','profiles','journey_entitlements','products','contacts','interactions','orders','dedications','playbook','journey_chapters','library_items','webhook_events','audit_log','journey_modules','journey_map_elements','journey_map_relations','library_favorites','financial_transactions']) t where to_regclass('public.'||t) is not null) = 18
  then raise exception 'A base ja esta instalada (18 tabelas). Nao precisas do 00: corre o 02.'; end if;
end $$;

create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());
alter table public.admins enable row level security;
grant all on public.admins to service_role;
create table if not exists public.profiles (id uuid primary key references auth.users(id) on delete cascade, display_name text, email text, created_at timestamptz not null default now());
alter table public.profiles enable row level security;
grant all on public.profiles to service_role;
create table if not exists public.contacts (id uuid primary key default gen_random_uuid(), name text, phone text, phone_norm text, email text, origin text not null default 'site-contacto', status text not null default 'novo_lead', tags text[] not null default '{}', consent_marketing boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), last_contact_at timestamptz);
alter table public.contacts enable row level security;
grant all on public.contacts to service_role;
create table if not exists public.interactions (id uuid primary key default gen_random_uuid(), contact_id uuid not null references public.contacts(id) on delete cascade, channel text not null default 'site' check (channel in ('whatsapp','site','email','telefone','nota')), direction text not null default 'entrada' check (direction in ('entrada','saida','nota')), body text not null check (char_length(body) between 1 and 4000), author uuid references auth.users(id), created_at timestamptz not null default now());
alter table public.interactions enable row level security;
grant all on public.interactions to service_role;
create table if not exists public.products (id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, kind text not null check (kind in ('book','journey')), ref_prefix text not null, price_kz numeric(14,2), hotmart_product_id text, checkout_url text, active boolean not null default true, created_at timestamptz not null default now());
alter table public.products enable row level security;
grant all on public.products to service_role;
create table if not exists public.orders (id uuid primary key default gen_random_uuid(), ref text not null unique, contact_id uuid not null references public.contacts(id), product_id uuid not null references public.products(id), quantity int not null default 1 check (quantity between 1 and 50), amount_kz numeric(14,2), status text not null default 'novo', payment_status text not null default 'pendente', payment_reference text, payment_confirmed_at timestamptz, delivery_method text, delivery_details text, cancel_reason text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), constraint reference_not_internal check (payment_reference is null or payment_reference <> ref));
alter table public.orders enable row level security;
grant all on public.orders to service_role;
create table if not exists public.dedications (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, position int not null, recipient_name text, message text, no_dedication boolean not null default false, unique (order_id, position));
alter table public.dedications enable row level security;
grant all on public.dedications to service_role;
create table if not exists public.playbook (id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, category text not null, body text not null, sort int not null default 0, active boolean not null default true);
alter table public.playbook enable row level security;
grant all on public.playbook to service_role;
create table if not exists public.journey_chapters (id uuid primary key default gen_random_uuid(), title text not null, summary text, body text, cover_url text, season int not null default 1, hotmart_url text, roadmap_url text, map_image_url text, materials jsonb not null default '[]', links jsonb not null default '[]', sort int not null default 0, published boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.journey_chapters enable row level security;
grant all on public.journey_chapters to service_role;
create table if not exists public.journey_modules (id uuid primary key default gen_random_uuid(), chapter_id uuid not null references public.journey_chapters(id) on delete cascade, title text not null, body text, video_url text, image_url text, sort int not null default 0, published boolean not null default false, created_at timestamptz not null default now());
alter table public.journey_modules enable row level security;
grant all on public.journey_modules to service_role;
create table if not exists public.journey_map_elements (id uuid primary key default gen_random_uuid(), chapter_id uuid not null references public.journey_chapters(id) on delete cascade, module_id uuid references public.journey_modules(id) on delete set null, parent_id uuid references public.journey_map_elements(id) on delete set null, element_type text not null default 'ideia', title text not null, body text, image_url text, sort int not null default 0, published boolean not null default false, created_at timestamptz not null default now());
alter table public.journey_map_elements enable row level security;
grant all on public.journey_map_elements to service_role;
create table if not exists public.journey_map_relations (id uuid primary key default gen_random_uuid(), chapter_id uuid not null references public.journey_chapters(id) on delete cascade, from_element_id uuid not null references public.journey_map_elements(id) on delete cascade, to_element_id uuid not null references public.journey_map_elements(id) on delete cascade, label text, sort int not null default 0, published boolean not null default false, created_at timestamptz not null default now());
alter table public.journey_map_relations enable row level security;
grant all on public.journey_map_relations to service_role;
create table if not exists public.library_items (id uuid primary key default gen_random_uuid(), title text not null, category text not null default 'outras', author text, author_url text, image_url text, image_alt text, description text, analysis text, link_url text, tags text[] not null default '{}', published boolean not null default false, created_at timestamptz not null default now());
alter table public.library_items enable row level security;
grant all on public.library_items to service_role;
create table if not exists public.library_favorites (user_id uuid not null references auth.users(id) on delete cascade, library_item_id uuid not null references public.library_items(id) on delete cascade, created_at timestamptz not null default now(), primary key (user_id, library_item_id));
alter table public.library_favorites enable row level security;
grant all on public.library_favorites to service_role;
create table if not exists public.journey_entitlements (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, source text not null default 'manual', external_reference text not null default '', status text not null default 'pending' check (status in ('pending','active','suspended','revoked','refunded')), granted_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (user_id, source, external_reference));
alter table public.journey_entitlements enable row level security;
grant all on public.journey_entitlements to service_role;
create table if not exists public.webhook_events (id uuid primary key default gen_random_uuid(), provider text not null, event_id text not null, event_type text, external_reference text, status text not null default 'recebido', detail text, received_at timestamptz not null default now(), unique (provider, event_id));
alter table public.webhook_events enable row level security;
grant all on public.webhook_events to service_role;
create table if not exists public.audit_log (id bigint generated always as identity primary key, at timestamptz not null default now(), actor uuid, action text not null, entity text, entity_id text, details jsonb);
alter table public.audit_log enable row level security;
grant all on public.audit_log to service_role;
create table if not exists public.financial_transactions (id uuid primary key default gen_random_uuid(), provider text not null, external_reference text not null, transaction_type text not null, user_id uuid references auth.users(id) on delete set null, product_id uuid references public.products(id) on delete set null, amount numeric(14,2) not null, currency text not null, occurred_at timestamptz not null default now(), unique (provider, external_reference, transaction_type));
alter table public.financial_transactions enable row level security;
grant all on public.financial_transactions to service_role;
create unique index if not exists contacts_phone_norm_uq on public.contacts(phone_norm) where phone_norm is not null;
create unique index if not exists orders_payment_reference_uq on public.orders(payment_reference) where payment_reference is not null;

-- Funções de base (só são criadas se não existirem)
do $do$ begin
if to_regprocedure('public.is_admin()') is null then
  create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $f$
    select exists (select 1 from public.admins a where a.user_id = auth.uid())
       and (coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
            or not exists (select 1 from auth.mfa_factors m where m.user_id = auth.uid() and m.status = 'verified')) $f$;
end if;
if to_regprocedure('public.has_active_access()') is null then
  create function public.has_active_access() returns boolean language sql stable security definer set search_path = '' as $f$
    select exists (select 1 from public.journey_entitlements e where e.user_id = auth.uid() and e.status = 'active') $f$;
end if;
if to_regprocedure('public.touch_updated_at()') is null then
  create function public.touch_updated_at() returns trigger language plpgsql as $f$
    begin new.updated_at := now(); return new; end $f$;
end if;
end $do$;

create sequence if not exists public.order_ref_seq;
create or replace function public.order_defaults() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and coalesce(new.ref,'') = '' then
    new.ref := coalesce((select p.ref_prefix from public.products p where p.id = new.product_id), 'ENC') || '-' || lpad(nextval('public.order_ref_seq')::text, 5, '0');
  end if;
  if new.payment_status = 'pago' and new.payment_confirmed_at is null then new.payment_confirmed_at := now(); end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists orders_defaults on public.orders;
create trigger orders_defaults before insert or update on public.orders for each row execute function public.order_defaults();
drop trigger if exists contacts_touch on public.contacts;
create trigger contacts_touch before update on public.contacts for each row execute function public.touch_updated_at();

-- Perfil criado automaticamente para cada utilizador
create or replace function public.novo_perfil() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, display_name) values (new.id, new.email, new.raw_user_meta_data->>'display_name')
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists xiri_novo_perfil on auth.users;
create trigger xiri_novo_perfil after insert on auth.users for each row execute function public.novo_perfil();
insert into public.profiles (id, email, display_name)
  select id, email, raw_user_meta_data->>'display_name' from auth.users on conflict (id) do nothing;

-- Permissões
grant select on public.admins to anon, authenticated;
drop policy if exists admins_self on public.admins;
create policy admins_self on public.admins for select to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.profiles to authenticated;
drop policy if exists profiles_admin on public.profiles;
create policy profiles_admin on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.contacts to authenticated;
drop policy if exists contacts_admin on public.contacts;
create policy contacts_admin on public.contacts for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.interactions to authenticated;
drop policy if exists interactions_admin on public.interactions;
create policy interactions_admin on public.interactions for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.products to authenticated;
drop policy if exists products_admin on public.products;
create policy products_admin on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.orders to authenticated;
drop policy if exists orders_admin on public.orders;
create policy orders_admin on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.dedications to authenticated;
drop policy if exists dedications_admin on public.dedications;
create policy dedications_admin on public.dedications for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.playbook to authenticated;
drop policy if exists playbook_admin on public.playbook;
create policy playbook_admin on public.playbook for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.journey_chapters to authenticated;
drop policy if exists journey_chapters_admin on public.journey_chapters;
create policy journey_chapters_admin on public.journey_chapters for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.journey_modules to authenticated;
drop policy if exists journey_modules_admin on public.journey_modules;
create policy journey_modules_admin on public.journey_modules for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.journey_map_elements to authenticated;
drop policy if exists journey_map_elements_admin on public.journey_map_elements;
create policy journey_map_elements_admin on public.journey_map_elements for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.journey_map_relations to authenticated;
drop policy if exists journey_map_relations_admin on public.journey_map_relations;
create policy journey_map_relations_admin on public.journey_map_relations for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.library_items to authenticated;
drop policy if exists library_items_admin on public.library_items;
create policy library_items_admin on public.library_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.journey_entitlements to authenticated;
drop policy if exists journey_entitlements_admin on public.journey_entitlements;
create policy journey_entitlements_admin on public.journey_entitlements for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.webhook_events to authenticated;
drop policy if exists webhook_events_admin on public.webhook_events;
create policy webhook_events_admin on public.webhook_events for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.financial_transactions to authenticated;
drop policy if exists financial_transactions_admin on public.financial_transactions;
create policy financial_transactions_admin on public.financial_transactions for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.audit_log to authenticated;
drop policy if exists audit_log_admin on public.audit_log;
create policy audit_log_admin on public.audit_log for select to authenticated using (public.is_admin());
drop policy if exists profiles_self on public.profiles;
create policy profiles_self on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists entitlements_self on public.journey_entitlements;
create policy entitlements_self on public.journey_entitlements for select to authenticated using (user_id = auth.uid());
drop policy if exists journey_chapters_member on public.journey_chapters;
create policy journey_chapters_member on public.journey_chapters for select to authenticated using (published and public.has_active_access());
drop policy if exists journey_modules_member on public.journey_modules;
create policy journey_modules_member on public.journey_modules for select to authenticated using (published and public.has_active_access());
drop policy if exists journey_map_elements_member on public.journey_map_elements;
create policy journey_map_elements_member on public.journey_map_elements for select to authenticated using (published and public.has_active_access());
drop policy if exists journey_map_relations_member on public.journey_map_relations;
create policy journey_map_relations_member on public.journey_map_relations for select to authenticated using (published and public.has_active_access());
drop policy if exists library_items_member on public.library_items;
create policy library_items_member on public.library_items for select to authenticated using (published and public.has_active_access());
grant select, insert, delete on public.library_favorites to authenticated;
drop policy if exists favorites_self on public.library_favorites;
create policy favorites_self on public.library_favorites for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Dados iniciais
insert into public.products (name, slug, kind, ref_prefix) values
  ('Judas Tem Depressão','judas-tem-depressao','book','JTD'),
  ('A Jornada do Criador','jornada-do-criador','journey','JC')
on conflict (slug) do nothing;
insert into public.playbook (slug, title, category, body) values
  ('pagamento-referencia','Pagamento por referência','pagamento','Referência de pagamento da encomenda {ref}: {referencia}. Valor: {valor} Kz.')
on conflict (slug) do nothing;
commit;
select 'Base criada. Agora corre o 02.' as estado;
