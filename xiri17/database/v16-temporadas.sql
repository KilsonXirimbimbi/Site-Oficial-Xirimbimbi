alter table public.journey_chapters add column if not exists season int not null default 1;
alter table public.journey_chapters add column if not exists hotmart_url text;
