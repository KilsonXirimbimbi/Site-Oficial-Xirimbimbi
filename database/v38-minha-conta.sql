-- v38: mudar o nome na área de membros, sem nomes ofensivos. Correr no Supabase > SQL Editor.
create or replace function public.nome_validado(p_nome text) returns text
language plpgsql immutable as $$
declare
  n text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  s text;
begin
  if char_length(n) < 2 or char_length(n) > 40 then raise exception 'nome_tamanho'; end if;
  if n !~ '^[[:alpha:]]+([ ''’.-]+[[:alpha:]]+)*\.?$' then raise exception 'nome_caracteres'; end if;
  s := translate(lower(n), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc');
  if exists (
    select 1 from regexp_split_to_table(s, '[^a-z]+') w
    where w = any (array[
      'puta','puto','putas','putos','caralho','caralhos','foda','fodase','foder','fodido','fodida',
      'merda','cona','conas','piroca','buceta','boceta','cabrao','cabra','corno','vaca','paneleiro',
      'viado','veado','bicha','paneleira','macaco','retardado','mongol','nazi','hitler',
      'fdp','pqp','vsf','vtnc','cuzao','cu','penis','vagina','porra','otario','burro','idiota',
      'fuck','shit','bitch','asshole','nigger','nigga','whore','slut',
      'admin','administrador','moderador','suporte','xirimbimbi'
    ])
  ) then raise exception 'nome_ofensivo'; end if;
  return n;
end $$;

-- Protege também contra alterações feitas directamente pela própria pessoa, fora do botão.
create or replace function public.proteger_nome() returns trigger language plpgsql as $$
begin
  if auth.uid() = new.id and new.display_name is distinct from old.display_name then
    new.display_name := public.nome_validado(new.display_name);
  end if;
  return new;
end $$;
drop trigger if exists proteger_nome on public.profiles;
create trigger proteger_nome before update on public.profiles for each row execute function public.proteger_nome();

create or replace function public.mudar_nome(p_nome text) returns text
language plpgsql security definer set search_path = public as $$
declare n text := public.nome_validado(p_nome);
begin
  if auth.uid() is null then raise exception 'sem_sessao'; end if;
  update public.profiles set display_name = n where id = auth.uid();
  if not found then raise exception 'sem_perfil'; end if;
  return n;
end $$;
revoke all on function public.mudar_nome(text) from public, anon;
grant execute on function public.mudar_nome(text) to authenticated;
