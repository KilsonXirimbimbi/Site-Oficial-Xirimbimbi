-- ============================================================================
-- Xirimbimbi — Esquema v2 (CRM, encomendas, pagamentos por referência, acessos
-- da Jornada, histórico). Para Supabase (PostgreSQL). Executar UMA vez, num
-- projecto novo, no SQL Editor. Substitui o jornada-schema.sql (que não deve
-- ser executado em simultâneo).
-- Regras: todas as tabelas têm RLS. Só quem está em public.admins gere dados.
-- Os visitantes e o site NUNCA escrevem directamente: usam /api/form (função
-- do servidor com a chave de serviço).
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------- Administradores -------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

-- ---------- Perfis e acesso à Jornada ---------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)), new.email)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create table if not exists public.journey_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null check (source in ('hotmart','manual','angola_order')),
  external_reference text not null,
  status text not null default 'pending' check (status in ('pending','active','revoked','refunded')),
  granted_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, source, external_reference)
);

create or replace function public.has_active_access()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.journey_entitlements e
                 where e.user_id = auth.uid() and e.status = 'active');
$$;

-- ---------- Produtos ---------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  kind text not null check (kind in ('book','journey')),
  ref_prefix text not null check (ref_prefix ~ '^[A-Z]{2,5}$'),
  price_kz numeric(14,2) check (price_kz is null or price_kz >= 0),
  hotmart_product_id text unique,
  checkout_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- CRM: contactos e histórico de contacto --------------------------
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text,
  phone text,
  phone_norm text,
  email text,
  origin text not null default 'manual',
  status text not null default 'novo_lead' check (status in (
    'novo_lead','contactado','interessado','em_processo_de_compra',
    'a_aguardar_pagamento','pago','em_preparacao','concluido','perdido','cancelado')),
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
  channel text not null default 'whatsapp' check (channel in ('whatsapp','site','email','telefone','nota')),
  direction text not null default 'nota' check (direction in ('entrada','saida','nota')),
  body text not null check (char_length(body) between 1 and 4000),
  author uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists interactions_contact_idx on public.interactions(contact_id, created_at desc);

-- ---------- Encomendas -------------------------------------------------------
create sequence if not exists public.order_seq;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,                       -- referência INTERNA (nunca é a de pagamento)
  contact_id uuid not null references public.contacts(id),
  product_id uuid not null references public.products(id),
  quantity int not null default 1 check (quantity between 1 and 50),
  status text not null default 'novo' check (status in (
    'novo','em_processo_de_compra','a_aguardar_pagamento','pago','em_preparacao','concluido','cancelado')),
  delivery_method text check (delivery_method in ('entrega','levantamento','digital')),
  delivery_details text,
  amount_kz numeric(14,2) check (amount_kz is null or amount_kz >= 0),
  payment_status text not null default 'pendente' check (payment_status in ('pendente','referencia_enviada','pago','reembolsado')),
  payment_reference text,                         -- referência de pagamento enviada ao cliente (externa)
  payment_reference_sent_at timestamptz,
  payment_confirmed_at timestamptz,
  payment_confirmed_by uuid references auth.users(id),
  cancel_reason text,
  source text not null default 'whatsapp',
  tags text[] not null default '{}',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint paid_needs_confirmation check (payment_status <> 'pago' or (payment_confirmed_at is not null and payment_confirmed_by is not null)),
  constraint reference_not_internal check (payment_reference is null or payment_reference <> ref)
);
-- evita encomendas abertas duplicadas do mesmo contacto para o mesmo produto
create unique index if not exists orders_one_open_per_contact_product
  on public.orders(contact_id, product_id) where status in ('novo','em_processo_de_compra','a_aguardar_pagamento');
create index if not exists orders_status_idx on public.orders(status);
create unique index if not exists orders_payment_reference_uq on public.orders(payment_reference) where payment_reference is not null;

create table if not exists public.dedications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  position int not null check (position >= 1),
  no_dedication boolean not null default false,
  recipient_name text,
  message text,
  unique (order_id, position),
  check (no_dedication or recipient_name is not null)
);

-- ---------- Playbook comercial ----------------------------------------------
create table if not exists public.playbook (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  body text not null,
  sort int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------- Jornada: capítulos (Mapa) e Biblioteca Criativa -----------------
create table if not exists public.journey_chapters (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  materials jsonb not null default '[]',
  links jsonb not null default '[]',
  sort int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('filmes','series','reels','livros','musica','artes_plasticas','outras')),
  image_url text,
  description text,
  analysis text,
  link_url text,
  tags text[] not null default '{}',
  published boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Eventos de webhook (idempotência) e histórico -------------------
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text,
  status text not null default 'recebido',
  detail text,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

create table if not exists public.audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor uuid,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'
);

-- ---------- Triggers ---------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

create or replace function public.orders_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare p text;
begin
  if new.ref is null or new.ref = '' then
    select ref_prefix into p from public.products where id = new.product_id;
    new.ref := p || '-' || to_char(now() at time zone 'Africa/Luanda','YYMMDD') || '-' || lpad(nextval('public.order_seq')::text, 4, '0');
  end if;
  if new.created_by is null then new.created_by := auth.uid(); end if;
  return new;
end $$;

create or replace function public.orders_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  if new.payment_status = 'pago' and old.payment_status <> 'pago' then
    new.payment_confirmed_at := coalesce(new.payment_confirmed_at, now());
    new.payment_confirmed_by := coalesce(new.payment_confirmed_by, auth.uid());
  end if;
  if new.payment_status = 'referencia_enviada' and new.payment_reference_sent_at is null then
    new.payment_reference_sent_at := now();
  end if;
  if new.quantity < old.quantity and exists (select 1 from public.dedications d where d.order_id = new.id and d.position > new.quantity) then
    raise exception 'Existem dedicatórias para exemplares acima da nova quantidade. Remove-as primeiro.';
  end if;
  return new;
end $$;

create or replace function public.orders_after_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare s text;
begin
  s := case new.status
    when 'em_processo_de_compra' then 'em_processo_de_compra'
    when 'a_aguardar_pagamento' then 'a_aguardar_pagamento'
    when 'pago' then 'pago'
    when 'em_preparacao' then 'em_preparacao'
    when 'concluido' then 'concluido'
    when 'cancelado' then 'cancelado' else null end;
  if s is not null then
    update public.contacts set status = s, updated_at = now() where id = new.contact_id and status <> 'perdido';
  end if;
  return null;
end $$;

create or replace function public.dedications_check()
returns trigger language plpgsql security definer set search_path = public as $$
declare q int;
begin
  select quantity into q from public.orders where id = new.order_id;
  if new.position > q then
    raise exception 'A dedicatória % excede a quantidade da encomenda (%).', new.position, q;
  end if;
  return new;
end $$;

create or replace function public.audit_row()
returns trigger language plpgsql security definer set search_path = public as $$
declare d jsonb := '{}'; k text; o jsonb; n jsonb; changed text[] := '{}';
begin
  if tg_op = 'INSERT' then
    d := jsonb_build_object('op','insert');
    if tg_table_name in ('orders') then d := d || jsonb_build_object('ref', to_jsonb(new)->>'ref'); end if;
    insert into public.audit_log(actor, action, entity, entity_id, details) values (auth.uid(),'insert',tg_table_name,(to_jsonb(new)->>'id'),d);
    return new;
  elsif tg_op = 'UPDATE' then
    o := to_jsonb(old); n := to_jsonb(new);
    for k in select jsonb_object_keys(n) loop
      if k <> 'updated_at' and (o->k) is distinct from (n->k) then changed := changed || k; end if;
    end loop;
    if array_length(changed,1) is null then return new; end if;
    d := jsonb_build_object('op','update','changed',to_jsonb(changed));
    if tg_table_name in ('orders','journey_entitlements','contacts') then
      if o ? 'status' and (o->'status') is distinct from (n->'status') then d := d || jsonb_build_object('status_de', o->'status', 'status_para', n->'status'); end if;
      if o ? 'payment_status' and (o->'payment_status') is distinct from (n->'payment_status') then d := d || jsonb_build_object('pagamento_de', o->'payment_status', 'pagamento_para', n->'payment_status'); end if;
    end if;
    insert into public.audit_log(actor, action, entity, entity_id, details) values (auth.uid(),'update',tg_table_name,(n->>'id'),d);
    return new;
  else
    insert into public.audit_log(actor, action, entity, entity_id, details) values (auth.uid(),'delete',tg_table_name,(to_jsonb(old)->>'id'),'{}');
    return old;
  end if;
end $$;

create trigger orders_bi before insert on public.orders for each row execute function public.orders_before_insert();
create trigger orders_bu before update on public.orders for each row execute function public.orders_before_update();
create trigger orders_ai after insert or update of status on public.orders for each row execute function public.orders_after_change();
create trigger dedications_bi before insert or update on public.dedications for each row execute function public.dedications_check();
create trigger contacts_touch before update on public.contacts for each row execute function public.touch_updated_at();
create trigger ent_touch before update on public.journey_entitlements for each row execute function public.touch_updated_at();
create trigger playbook_touch before update on public.playbook for each row execute function public.touch_updated_at();

create trigger audit_orders after insert or update or delete on public.orders for each row execute function public.audit_row();
create trigger audit_contacts after insert or update or delete on public.contacts for each row execute function public.audit_row();
create trigger audit_ent after insert or update or delete on public.journey_entitlements for each row execute function public.audit_row();
create trigger audit_products after insert or update or delete on public.products for each row execute function public.audit_row();
create trigger audit_playbook after insert or update or delete on public.playbook for each row execute function public.audit_row();
create trigger audit_admins after insert or update or delete on public.admins for each row execute function public.audit_row();

-- ---------- Funções só para o servidor (chave de serviço) -------------------
-- Regista um contacto vindo do site (sem duplicar por telefone) e guarda a mensagem.
create or replace function public.register_site_contact(
  p_name text, p_phone text, p_email text, p_origin text, p_message text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_norm text; v_id uuid;
begin
  v_norm := nullif(regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g'), '');
  if v_norm is not null then
    select id into v_id from public.contacts where phone_norm = v_norm;
  end if;
  if v_id is null then
    insert into public.contacts(name, phone, phone_norm, email, origin)
    values (left(p_name,120), left(p_phone,40), v_norm, left(p_email,160), left(coalesce(p_origin,'site'),60))
    returning id into v_id;
  else
    update public.contacts set last_contact_at = now(),
      name = coalesce(name, left(p_name,120)), email = coalesce(email, left(p_email,160)) where id = v_id;
  end if;
  if p_message is not null and p_message <> '' then
    insert into public.interactions(contact_id, channel, direction, body)
    values (v_id, 'site', 'entrada', left(p_message, 4000));
  end if;
  return v_id;
end $$;

create or replace function public.admin_find_user(p_email text)
returns uuid language sql stable security definer set search_path = public, auth as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;

revoke all on function public.register_site_contact(text,text,text,text,text) from public, anon, authenticated;
revoke all on function public.admin_find_user(text) from public, anon, authenticated;
grant execute on function public.register_site_contact(text,text,text,text,text) to service_role;
grant execute on function public.admin_find_user(text) to service_role;

-- ---------- Segurança ao nível da linha (RLS) -------------------------------
alter table public.admins enable row level security;
alter table public.profiles enable row level security;
alter table public.journey_entitlements enable row level security;
alter table public.products enable row level security;
alter table public.contacts enable row level security;
alter table public.interactions enable row level security;
alter table public.orders enable row level security;
alter table public.dedications enable row level security;
alter table public.playbook enable row level security;
alter table public.journey_chapters enable row level security;
alter table public.library_items enable row level security;
alter table public.webhook_events enable row level security;
alter table public.audit_log enable row level security;

-- administradores: leitura da própria linha (para o painel saber se é admin); sem escrita pela API
create policy admins_self_read on public.admins for select to authenticated using (user_id = auth.uid());

-- perfis
create policy profiles_own_read on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_own_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- acessos da Jornada: o utilizador vê os seus; só o admin altera
create policy ent_own_read on public.journey_entitlements for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy ent_admin_write on public.journey_entitlements for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- tabelas internas: só admin
create policy products_admin on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy contacts_admin on public.contacts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy interactions_admin on public.interactions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy orders_admin on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy dedications_admin on public.dedications for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy playbook_admin on public.playbook for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy webhook_admin_read on public.webhook_events for select to authenticated using (public.is_admin());
create policy audit_admin_read on public.audit_log for select to authenticated using (public.is_admin());

-- conteúdos da Jornada: admin gere; participantes com acesso activo lêem o publicado
create policy chapters_admin on public.journey_chapters for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy chapters_member_read on public.journey_chapters for select to authenticated using (published and public.has_active_access());
create policy library_admin on public.library_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy library_member_read on public.library_items for select to authenticated using (published and public.has_active_access());

-- Permissões de tabela (a RLS acima é que decide linha a linha).
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
-- anon (visitantes) não tem permissões nem políticas: não lê nem escreve nada.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

-- ---------- Dados iniciais --------------------------------------------------
insert into public.products(slug, name, kind, ref_prefix, active) values
  ('judas-tem-depressao', 'Judas Tem Depressão', 'book', 'JTD', true),
  ('jornada-do-criador', 'A Jornada do Criador', 'journey', 'JDC', true)
on conflict (slug) do nothing;

insert into public.playbook(slug, title, category, body, sort) values
  ('boas-vindas','Boas-vindas','Boas-vindas','Olá! Obrigado pelo teu contacto. Em que posso ajudar?',10),
  ('produtos','Apresentação dos produtos','Produtos','Temos o livro Judas Tem Depressão e a Jornada do Criador. Sobre qual queres saber mais?',20),
  ('precos','Preços','Preços','Preencher com os preços actuais.',30),
  ('pagamento-referencia','Pagamento por referência','Pagamentos','Para pagares a encomenda {ref}, usa esta referência: {referencia}. Valor: {valor} Kz. Quando pagares, envia-me o comprovativo para eu confirmar.',40),
  ('entregas','Entregas','Entregas','Preencher com as condições de entrega e levantamento.',50),
  ('indecisos','Clientes indecisos','Vendas','Preencher com a resposta a quem ainda está indeciso.',60),
  ('encomenda-incompleta','Encomenda incompleta','Vendas','Faltam-me alguns dados para fechar a tua encomenda. Podes enviá-los?',70),
  ('comprovativo','Comprovativo pendente','Pagamentos','Recebi o teu comprovativo. Vou confirmar o pagamento e aviso-te assim que estiver validado.',80),
  ('pagamento-confirmado','Confirmação de pagamento','Pagamentos','Pagamento confirmado. Obrigado! A tua encomenda {ref} está em preparação.',90),
  ('pos-venda','Pós-venda','Pós-venda','Olá! Recebeste tudo bem? Gostava de saber o que achaste.',100),
  ('reclamacoes','Reclamações','Reclamações','Lamento o sucedido. Conta-me o que aconteceu para eu resolver.',110),
  ('cancelamentos','Cancelamentos','Cancelamentos','Registei o cancelamento da encomenda {ref}.',120)
on conflict (slug) do nothing;

-- ============================================================================
-- PRIMEIRO ADMINISTRADOR (executar DEPOIS de criares o teu utilizador em
-- Authentication > Users, trocando o e-mail pelo teu):
--   insert into public.admins(user_id)
--   select id from auth.users where email = 'O_TEU_EMAIL_AQUI';
-- ============================================================================
