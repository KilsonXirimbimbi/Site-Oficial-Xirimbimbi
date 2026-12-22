\set ON_ERROR_STOP off
\pset tuples_only on
set client_min_messages = notice;
create schema if not exists t; grant usage on schema t to public;
create or replace function t.chk(nome text, q text, esperado text) returns void language plpgsql as $$
declare r text;
begin
  begin execute q into r; exception when others then r := 'ERR'; end;
  raise notice '% | % | esperado=% obtido=%', case when r = esperado then 'PASS' else 'FAIL' end, nome, esperado, r;
end $$;

-- ---- dados de teste (como postgres) ----
truncate auth.users, auth.mfa_factors cascade;
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-00000000000a','ativo@x.pt'),('00000000-0000-0000-0000-00000000000b','semacesso@x.pt'),
 ('00000000-0000-0000-0000-00000000000c','suspenso@x.pt'),('00000000-0000-0000-0000-0000000000d1','admin_mfa@x.pt'),
 ('00000000-0000-0000-0000-0000000000d2','admin_sem_mfa@x.pt');
insert into public.admins(user_id) values ('00000000-0000-0000-0000-0000000000d1'),('00000000-0000-0000-0000-0000000000d2');
insert into auth.mfa_factors(user_id,status) values ('00000000-0000-0000-0000-0000000000d1','verified');
insert into public.journey_entitlements(user_id,source,external_reference,status) values
 ('00000000-0000-0000-0000-00000000000a','hotmart','h-1','active'),
 ('00000000-0000-0000-0000-00000000000c','hotmart','h-2','suspended');
update public.journey_chapters set published = true where sort = 10;      -- 1 publicado, 3 por publicar
insert into public.journey_modules(chapter_id,title,published) select id,'m-pub',true from public.journey_chapters where sort=10;
insert into public.library_items(title,category,published) values ('pub','filmes',true),('rascunho','filmes',false);
insert into public.contacts(name,phone,phone_norm) values ('cliente','111','111');
insert into public.financial_transactions(provider,external_reference,transaction_type,amount,currency) values ('hotmart','t1','sale',10,'EUR');
insert into public.webhook_events(provider,event_id,event_type) values ('hotmart','e1','PURCHASE_APPROVED');

select set_config('t.draft',(select id::text from public.library_items where not published limit 1),false);
-- ===== VISITANTE (anon) =====
set role anon;
select t.chk('anon: não lê capítulos','select count(*)::text from public.journey_chapters','ERR');
select t.chk('anon: não lê financeiro','select count(*)::text from public.financial_transactions','ERR');
select t.chk('anon: não lê contactos','select count(*)::text from public.contacts','ERR');
select t.chk('anon: não executa admin_find_user',$$select public.admin_find_user('a')::text$$,'ERR');
select t.chk('anon: não executa register_site_contact',$$select public.register_site_contact('a','1','a','x','m')::text$$,'ERR');
reset role;

-- ===== PARTICIPANTE SEM ACESSO =====
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000b',false), set_config('request.jwt.claims','{"aal":"aal1"}',false);
set role authenticated;
select t.chk('sem acesso: capítulos = 0','select count(*)::text from public.journey_chapters','0');
select t.chk('sem acesso: módulos = 0','select count(*)::text from public.journey_modules','0');
select t.chk('sem acesso: biblioteca = 0','select count(*)::text from public.library_items','0');
select t.chk('sem acesso: não vê entitlements de outros','select count(*)::text from public.journey_entitlements','0');
select t.chk('sem acesso: não se auto-concede acesso',$$with x as (insert into public.journey_entitlements(user_id,source,external_reference,status) values ('00000000-0000-0000-0000-00000000000b','manual','x','active') returning 1) select count(*)::text from x$$,'ERR');
reset role;

-- ===== PARTICIPANTE COM ACESSO ACTIVO =====
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a',false), set_config('request.jwt.claims','{"aal":"aal1"}',false);
set role authenticated;
select t.chk('activo: vê só 1 capítulo publicado','select count(*)::text from public.journey_chapters','1');
select t.chk('activo: vê módulo publicado','select count(*)::text from public.journey_modules','1');
select t.chk('activo: vê só biblioteca publicada','select count(*)::text from public.library_items','1');
select t.chk('activo: vê apenas o seu entitlement','select count(*)::text from public.journey_entitlements','1');
select t.chk('activo: não lê contactos','select count(*)::text from public.contacts','0');
select t.chk('activo: não lê financeiro','select count(*)::text from public.financial_transactions','0');
select t.chk('activo: não lê webhooks','select count(*)::text from public.webhook_events','0');
select t.chk('activo: não lê histórico','select count(*)::text from public.audit_log','0');
select t.chk('activo: não altera o seu entitlement',$$with x as (update public.journey_entitlements set status='active' returning 1) select count(*)::text from x$$,'0');
select t.chk('activo: não se torna admin',$$with x as (insert into public.admins(user_id) values ('00000000-0000-0000-0000-00000000000a') returning 1) select count(*)::text from x$$,'ERR');
select t.chk('activo: não cria capítulo',$$with x as (insert into public.journey_chapters(title) values ('hack') returning 1) select count(*)::text from x$$,'ERR');
select t.chk('activo: NÃO consegue mudar o e-mail do perfil',$$with x as (update public.profiles set email='falso@x.pt' where id=auth.uid() returning 1) select count(*)::text from x$$,'ERR');
select t.chk('activo: consegue mudar o nome do perfil',$$with x as (update public.profiles set display_name='Novo' where id=auth.uid() returning 1) select count(*)::text from x$$,'1');
select t.chk('activo: favorito próprio ok',$$with x as (insert into public.library_favorites(user_id,library_item_id) select auth.uid(), id from public.library_items where published returning 1) select count(*)::text from x$$,'1');
select t.chk('activo: favorito de rascunho recusado',$$with x as (insert into public.library_favorites(user_id,library_item_id) values (auth.uid(), current_setting('t.draft')::uuid) returning 1) select count(*)::text from x$$,'ERR');
select t.chk('activo: favorito em nome de outro recusado',$$with x as (insert into public.library_favorites(user_id,library_item_id) select '00000000-0000-0000-0000-00000000000b', id from public.library_items where published returning 1) select count(*)::text from x$$,'ERR');
reset role;

-- ===== PARTICIPANTE SUSPENSO =====
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000c',false);
set role authenticated;
select t.chk('suspenso: capítulos = 0','select count(*)::text from public.journey_chapters','0');
select t.chk('suspenso: biblioteca = 0','select count(*)::text from public.library_items','0');
reset role;
select t.chk('suspenso: estado válido na base de dados',$$select count(*)::text from public.journey_entitlements where status='suspended'$$,'1');

-- ===== ADMIN COM 2FA — sessão SEM código (aal1) =====
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000d1',false), set_config('request.jwt.claims','{"aal":"aal1"}',false);
set role authenticated;
select t.chk('admin 2FA aal1: is_admin() = false','select public.is_admin()::text','false');
select t.chk('admin 2FA aal1: não lê contactos','select count(*)::text from public.contacts','0');
select t.chk('admin 2FA aal1: não escreve capítulos',$$with x as (insert into public.journey_chapters(title) values ('x') returning 1) select count(*)::text from x$$,'ERR');
select t.chk('admin 2FA aal1: não lê financeiro','select count(*)::text from public.financial_transactions','0');
reset role;
select t.chk('admin_session_ok aal1 c/ 2FA = false',$$select public.admin_session_ok('00000000-0000-0000-0000-0000000000d1','aal1')::text$$,'false');

-- ===== ADMIN COM 2FA — sessão verificada (aal2) =====
select set_config('request.jwt.claims','{"aal":"aal2"}',false);
set role authenticated;
select t.chk('admin aal2: is_admin() = true','select public.is_admin()::text','true');
select t.chk('admin aal2: lê contactos','select count(*)::text from public.contacts','1');
select t.chk('admin aal2: lê financeiro','select count(*)::text from public.financial_transactions','1');
select t.chk('admin aal2: lê webhooks','select count(*)::text from public.webhook_events','1');
select t.chk('admin aal2: cria capítulo',$$with x as (insert into public.journey_chapters(title,sort) values ('Novo',50) returning 1) select count(*)::text from x$$,'1');
select t.chk('admin aal2: suspende acesso',$$with x as (update public.journey_entitlements set status='suspended' where external_reference='h-1' returning 1) select count(*)::text from x$$,'1');
select t.chk('admin aal2: histórico regista a criação do capítulo',$$select count(*)::text from public.audit_log where entity='journey_chapters' and action='insert' and actor='00000000-0000-0000-0000-0000000000d1'$$,'1');
select t.chk('admin aal2: histórico regista a suspensão',$$select count(*)::text from public.audit_log where entity='journey_entitlements' and details->>'status_para'='suspended'$$,'1');
reset role;
select t.chk('admin_session_ok aal2 = true',$$select public.admin_session_ok('00000000-0000-0000-0000-0000000000d1','aal2')::text$$,'true');

-- ===== ADMIN SEM 2FA configurado (precisa de entrar para o configurar) =====
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000d2',false), set_config('request.jwt.claims','{"aal":"aal1"}',false);
set role authenticated;
select t.chk('admin sem 2FA: is_admin() = true','select public.is_admin()::text','true');
select t.chk('authenticated não executa admin_session_ok',$$select public.admin_session_ok('00000000-0000-0000-0000-0000000000d2','aal1')::text$$,'ERR');
reset role;
select t.chk('admin_session_ok: não-admin = false',$$select public.admin_session_ok('00000000-0000-0000-0000-00000000000a','aal2')::text$$,'false');
