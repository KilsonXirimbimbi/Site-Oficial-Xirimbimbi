-- Xirimbimbi v20 — extensão opcional do portfólio e mapas por capítulo.
-- Fazer backup antes. Executar uma única vez no Supabase SQL Editor.

alter table public.portfolio_items
  add column if not exists gallery_images jsonb not null default '[]'::jsonb;

alter table public.journey_chapters
  add column if not exists roadmap_url text,
  add column if not exists map_image_url text;

-- Restringir o formato do campo de galeria a uma lista JSON.
alter table public.portfolio_items
  drop constraint if exists portfolio_gallery_images_is_array;
alter table public.portfolio_items
  add constraint portfolio_gallery_images_is_array
  check (jsonb_typeof(gallery_images) = 'array');
