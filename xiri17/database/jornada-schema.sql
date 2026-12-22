-- Esquema inicial Supabase para a área reservada da Jornada do Criador.
-- Executar apenas depois de criar o projecto Supabase e rever as políticas.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.journey_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null check (source in ('hotmart','manual','angola_order')),
  external_reference text,
  status text not null default 'pending' check (status in ('pending','active','revoked','refunded')),
  created_at timestamptz not null default now(),
  unique(user_id, source, external_reference)
);

create table if not exists public.journey_resources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  resource_type text not null check (resource_type in ('mapa','biblioteca','material')),
  destination_url text,
  requires_active_entitlement boolean not null default true,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.journey_entitlements enable row level security;
alter table public.journey_resources enable row level security;

create policy "profile owner reads own profile" on public.profiles
for select to authenticated using (auth.uid() = id);
create policy "profile owner updates own profile" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "user reads own entitlements" on public.journey_entitlements
for select to authenticated using (auth.uid() = user_id);
create policy "authenticated reads published resources" on public.journey_resources
for select to authenticated using (published = true);

-- IMPORTANTE:
-- 1. Criar perfil automaticamente via trigger ou backend seguro.
-- 2. Só backend/webhook verificado deve criar/activar journey_entitlements.
-- 3. Nunca colocar service_role key no JavaScript do navegador.
-- 4. Validar compra Hotmart por webhook antes de conceder acesso.
-- 5. Para pagamentos em Angola, confirmar o pagamento antes de activar entitlement.
