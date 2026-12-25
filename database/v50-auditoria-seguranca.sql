-- Só leitura: não altera nada. Correr no SQL Editor e guardar o resultado.
select 'tabela sem RLS' tipo, tablename objecto, '' detalhe from pg_tables where schemaname='public' and not rowsecurity
union all select 'política', tablename||' / '||policyname, cmd||' '||roles::text||' using: '||coalesce(qual,'-')||' check: '||coalesce(with_check,'-') from pg_policies where schemaname='public'
union all select 'função security definer', p.oid::regprocedure::text, 'anon='||has_function_privilege('anon',p.oid,'execute')||' membro='||has_function_privilege('authenticated',p.oid,'execute') from pg_proc p where p.pronamespace='public'::regnamespace and p.prosecdef
order by 1,2;
