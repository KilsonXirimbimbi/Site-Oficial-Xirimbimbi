-- Jornada do Criador: expansão incremental v1.
-- Pré-requisito: database/schema-v2.sql já executado.
-- Não elimina dados existentes. Executar uma única vez no SQL Editor do Supabase.

begin;

-- A referência da transacção permite que um reembolso anterior prevaleça mesmo antes da conta existir.
alter table public.webhook_events add column if not exists external_reference text;
create index if not exists webhook_events_external_reference_idx
  on public.webhook_events(provider, external_reference, event_type);

-- Conteúdos adicionais da Biblioteca Global.
alter table public.library_items
  add column if not exists author text,
  add column if not exists author_url text,
  add column if not exists image_alt text,
  add column if not exists source_type text,
  add column if not exists updated_at timestamptz not null default now();

-- Módulos de cada capítulo.
create table if not exists public.journey_modules (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.journey_chapters(id) on delete cascade,
  title text not null,
  body text,
  video_url text,
  sort integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists journey_modules_chapter_sort_idx
  on public.journey_modules(chapter_id, sort);

-- Elementos pertencentes a um mapa/capítulo específico.
create table if not exists public.journey_map_elements (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.journey_chapters(id) on delete cascade,
  module_id uuid references public.journey_modules(id) on delete set null,
  parent_id uuid references public.journey_map_elements(id) on delete set null,
  element_type text not null default 'ideia',
  title text not null,
  body text,
  image_url text,
  sort integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists journey_map_elements_chapter_sort_idx
  on public.journey_map_elements(chapter_id, sort);
create index if not exists journey_map_elements_parent_idx
  on public.journey_map_elements(parent_id);

-- Relações direccionadas entre elementos do mesmo capítulo.
create table if not exists public.journey_map_relations (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.journey_chapters(id) on delete cascade,
  from_element_id uuid not null references public.journey_map_elements(id) on delete cascade,
  to_element_id uuid not null references public.journey_map_elements(id) on delete cascade,
  label text,
  sort integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  constraint journey_map_relation_not_self check (from_element_id <> to_element_id),
  constraint journey_map_relation_unique unique(from_element_id,to_element_id)
);
create index if not exists journey_map_relations_chapter_idx
  on public.journey_map_relations(chapter_id, sort);

-- Impede ligações cruzadas entre mapas de capítulos diferentes.
create or replace function public.validate_journey_map_relation()
returns trigger language plpgsql set search_path = public as $$
declare source_chapter uuid; target_chapter uuid;
begin
  select chapter_id into source_chapter from public.journey_map_elements where id = new.from_element_id;
  select chapter_id into target_chapter from public.journey_map_elements where id = new.to_element_id;
  if source_chapter is null or target_chapter is null
     or source_chapter <> new.chapter_id or target_chapter <> new.chapter_id then
    raise exception 'Os elementos relacionados têm de pertencer ao mesmo capítulo.';
  end if;
  return new;
end $$;
drop trigger if exists journey_map_relation_validate on public.journey_map_relations;
create trigger journey_map_relation_validate before insert or update
on public.journey_map_relations for each row execute function public.validate_journey_map_relation();

-- Favoritos individuais de cada participante.
create table if not exists public.library_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, library_item_id)
);

-- Registo financeiro multi-moeda. Não calcula taxas nem valores líquidos.
create table if not exists public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  external_reference text,
  user_id uuid references auth.users(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  transaction_type text not null check (transaction_type in ('sale','refund','chargeback','fee','adjustment')),
  status text not null default 'recorded',
  amount numeric(14,2) not null check (amount >= 0),
  currency char(3) not null,
  gross_amount numeric(14,2) check (gross_amount is null or gross_amount >= 0),
  fee_amount numeric(14,2) check (fee_amount is null or fee_amount >= 0),
  net_amount numeric(14,2) check (net_amount is null or net_amount >= 0),
  occurred_at timestamptz,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique(provider, external_reference, transaction_type)
);

-- Atualização de updated_at.
drop trigger if exists library_items_touch on public.library_items;
create trigger library_items_touch before update on public.library_items
for each row execute function public.touch_updated_at();
drop trigger if exists journey_modules_touch on public.journey_modules;
create trigger journey_modules_touch before update on public.journey_modules
for each row execute function public.touch_updated_at();
drop trigger if exists journey_map_elements_touch on public.journey_map_elements;
create trigger journey_map_elements_touch before update on public.journey_map_elements
for each row execute function public.touch_updated_at();
drop trigger if exists audit_financial_transactions on public.financial_transactions;
create trigger audit_financial_transactions after insert or update or delete
on public.financial_transactions for each row execute function public.audit_row();

-- RLS: participantes só lêem conteúdo publicado com acesso activo.
alter table public.journey_modules enable row level security;
alter table public.journey_map_elements enable row level security;
alter table public.journey_map_relations enable row level security;
alter table public.library_favorites enable row level security;
alter table public.financial_transactions enable row level security;

drop policy if exists journey_modules_admin on public.journey_modules;
create policy journey_modules_admin on public.journey_modules
for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists journey_modules_member_read on public.journey_modules;
create policy journey_modules_member_read on public.journey_modules
for select to authenticated using (
  published and exists (
    select 1 from public.journey_chapters c
    where c.id = chapter_id and c.published
  ) and public.has_active_access()
);

drop policy if exists journey_map_elements_admin on public.journey_map_elements;
create policy journey_map_elements_admin on public.journey_map_elements
for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists journey_map_elements_member_read on public.journey_map_elements;
create policy journey_map_elements_member_read on public.journey_map_elements
for select to authenticated using (
  published and exists (
    select 1 from public.journey_chapters c
    where c.id = chapter_id and c.published
  ) and public.has_active_access()
);

drop policy if exists journey_map_relations_admin on public.journey_map_relations;
create policy journey_map_relations_admin on public.journey_map_relations
for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists journey_map_relations_member_read on public.journey_map_relations;
create policy journey_map_relations_member_read on public.journey_map_relations
for select to authenticated using (
  published and exists (
    select 1 from public.journey_chapters c
    where c.id = chapter_id and c.published
  ) and public.has_active_access()
);

drop policy if exists library_favorites_owner on public.library_favorites;
create policy library_favorites_owner on public.library_favorites
for all to authenticated using (auth.uid() = user_id and public.has_active_access())
with check (
  auth.uid() = user_id and public.has_active_access()
  and exists (select 1 from public.library_items li
              where li.id = library_item_id and li.published)
);

drop policy if exists financial_transactions_admin on public.financial_transactions;
create policy financial_transactions_admin on public.financial_transactions
for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.journey_modules,
  public.journey_map_elements, public.journey_map_relations,
  public.library_favorites, public.financial_transactions to authenticated;
grant all on public.journey_modules, public.journey_map_elements,
  public.journey_map_relations, public.library_favorites,
  public.financial_transactions to service_role;
revoke all on public.financial_transactions from anon;

-- Índices para pesquisa e filtragem.
create index if not exists library_items_published_category_idx
  on public.library_items(published, category);
create index if not exists journey_chapters_published_sort_idx
  on public.journey_chapters(published, sort);

commit;
