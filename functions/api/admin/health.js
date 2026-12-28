// Diagnóstico para o painel: diz exactamente o que está mal configurado, sem revelar segredos.
// Só administradores autenticados. Devolve apenas estados (ok / falta / aviso) e instruções.
import { json, rest, cfg, keyKind, svcHeaders } from '../../_lib/supabase.js';

const TABLES = [
  ['contacts', 'id,name,phone,phone_norm,email,origin,status,last_contact_at', 'Formulário "Falar comigo" e contactos'],
  ['interactions', 'contact_id,channel,direction,body', 'Mensagens recebidas pelo formulário'],
  ['profiles', 'id,display_name,email', 'Perfis dos participantes'],
  ['journey_entitlements', 'user_id,source,external_reference,status,granted_by', 'Acessos à Jornada'],
  ['products', 'id,name,kind,hotmart_product_id,price_kz', 'Produtos (livro e Jornada)'],
  ['orders', 'id,ref,contact_id,product_id,status,payment_status,amount_kz', 'Encomendas'],
  ['journey_chapters', 'id,title,body,sort,published', 'Capítulos'],
  ['journey_modules', 'id,chapter_id,title', 'Módulos'],
  ['journey_map_drafts', 'chapter_id,data', 'Mapa do Criador (rascunho)'],
  ['journey_map_published', 'chapter_id,data', 'Mapa do Criador (publicado)'],
  ['library_items', 'id,title,category,image_url', 'Biblioteca Criativa'],
  ['webhook_events', 'provider,event_id,status', 'Eventos da Hotmart'],
  ['audit_log', 'actor,action', 'Histórico de operações'],
  ['financial_transactions', 'provider,external_reference,transaction_type,amount,currency', 'Registo financeiro'],
  ['journey_chapters', 'summary,cover_url', 'v13: resumo e capa dos capítulos', 'v13'],
  ['journey_modules', 'image_url', 'v13: imagem dos módulos', 'v13'],
  ['journey_settings', 'key,value', 'v13: cartão da série', 'v13'],
  ['journey_support_requests', 'id,user_id,email,subject,message,attachment_path,status', 'v18: pedidos de apoio e reclamações', 'v18'],
  ['portfolio_items', 'id,title,category,image_url,published,sort', 'v18: portfólio editável', 'v18']
];
const FIX = 'Executa o ficheiro database/ATUALIZAR-TUDO.sql no Supabase (SQL Editor). O guia explica passo a passo.';

export async function onRequestGet({ request, env }) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ ok: false, error: 'sem_sessao' }, 401);
  const checks = [];
  const add = (group, label, status, help) => checks.push({ group, label, status, help: help || '' });

  const url = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  let c = null; try { c = cfg(env); } catch { /* tratado abaixo */ }
  // 1. variáveis (apenas se existem; nunca os valores)
  const kind = keyKind(env.SUPABASE_SERVICE_ROLE_KEY);
  add('Cloudflare', 'SUPABASE_URL', url ? 'ok' : 'falta', url ? '' : 'Cloudflare Pages > Settings > Variables and Secrets: adiciona SUPABASE_URL (https://xxxx.supabase.co).');
  add('Cloudflare', 'SUPABASE_SERVICE_ROLE_KEY', kind === 'jwt' || kind === 'sb_secret' ? 'ok' : 'falta', kind === 'em_falta' ? 'Falta a chave secreta do Supabase (Project Settings > API Keys). Tem de ser a service_role / secret, nunca a anon/publishable.' : kind === 'publishable_ERRADA' ? 'A chave configurada é a PÚBLICA (publishable). Tem de ser a secreta (service_role ou sb_secret_).' : kind === 'desconhecido' ? 'O formato da chave não é reconhecido. Copia de novo a chave secreta do Supabase.' : '');
  add('Cloudflare', 'SUPABASE_ANON_KEY', env.SUPABASE_ANON_KEY ? 'ok' : 'aviso', env.SUPABASE_ANON_KEY ? '' : 'Recomendado: adiciona SUPABASE_ANON_KEY (chave pública) para validar sessões.');
  add('Cloudflare', 'RESEND_API_KEY', env.RESEND_API_KEY ? 'ok' : 'falta', env.RESEND_API_KEY ? '' : 'Sem esta chave nenhum e-mail de acesso ou recuperação é enviado. Cria uma chave em resend.com > API Keys e adiciona-a.');
  const from = env.RESEND_FROM_EMAIL || 'Xirimbimbi <no-reply@xirimbimbi.com>';
  add('Cloudflare', 'RESEND_FROM_EMAIL', env.RESEND_FROM_EMAIL ? 'ok' : 'aviso', env.RESEND_FROM_EMAIL ? '' : 'Não definido: usa-se "' + from + '". O domínio do remetente tem de estar verificado no Resend.');
  add('Cloudflare', 'SITE_URL', env.SITE_URL ? 'ok' : 'aviso', env.SITE_URL ? '' : 'Não definido: usa-se https://xirimbimbi.com para os links dos e-mails.');
  add('Cloudflare', 'HOTMART_HOTTOK', env.HOTMART_HOTTOK ? 'ok' : 'falta', env.HOTMART_HOTTOK ? '' : 'Sem o hottok a Hotmart não consegue activar acessos automaticamente.');
  if (!c) return json({ ok: true, checks });

  // 2. quem pede é administrador?
  const meRes = await fetch(`${c.url}/auth/v1/user`, { headers: { apikey: c.anon || c.service, Authorization: 'Bearer ' + token } });
  if (!meRes.ok) return json({ ok: false, error: 'sessao_invalida' }, 401);
  const me = await meRes.json();
  const adm = await rest(env, 'admins', { query: `?select=user_id&user_id=eq.${encodeURIComponent(me.id)}&limit=1` });
  if (adm.status === 401 || adm.status === 403) return json({ ok: true, checks: [...checks, { group: 'Supabase', label: 'Chave secreta', status: 'falta', help: 'O Supabase recusou a chave configurada em SUPABASE_SERVICE_ROLE_KEY. Copia-a de novo (Project Settings > API Keys) e faz novo deploy.' }] });
  if (!adm.ok || !adm.data?.length) return json({ ok: false, error: 'sem_permissao' }, 403);

  // 3. tabelas e colunas (um pedido leve a cada uma)
  for (const [t, cols, label, tag] of TABLES) {
    const r = await rest(env, t, { query: `?select=${cols}&limit=1` });
    if (r.ok) add(tag ? 'Migração ' + tag : 'Base de dados', label, 'ok');
    else {
      const code = r.data && r.data.code;
      const why = code === 'PGRST205' || code === '42P01' ? 'A tabela "' + t + '" não existe.' : code === '42703' ? 'Falta uma coluna em "' + t + '".' : 'Erro ' + r.status + ' em "' + t + '".';
      add(tag ? 'Migração ' + tag : 'Base de dados', label, 'falta', why + ' ' + (tag === 'v18' ? 'Executa database/v18-site-experience.sql.' : FIX));
    }
  }
  // 4. funções SQL
  const fn = async (name, body, label, expectBool) => { const r = await rest(env, 'rpc/' + name, { method: 'POST', body }); add('Base de dados', label, r.ok ? 'ok' : 'falta', r.ok ? '' : (r.status === 404 ? 'A função "' + name + '" não existe. ' : 'A função "' + name + '" falhou (' + r.status + '). ') + FIX); };
  await fn('admin_session_ok', { p_user: me.id, p_aal: 'aal1' }, 'Verificação de administrador no servidor (admin_session_ok)');
  await fn('admin_find_user', { p_email: 'diagnostico@invalid.local' }, 'Procura de utilizadores (admin_find_user)');
  await fn('rate_limit_hit', { p_key: 'diagnostico', p_limit: 1000, p_window_seconds: 60 }, 'Limite de pedidos (rate_limit_hit)');
  // 5. armazenamento de imagens
  const bk = await fetch(`${c.url}/storage/v1/bucket/site-media`, { headers: svcHeaders(c.service) });
  add('Migração v13', 'Armazenamento de imagens (bucket site-media)', bk.ok ? 'ok' : 'falta', bk.ok ? '' : FIX);
  // 6. Auth admin (criar contas)
  const au = await fetch(`${c.url}/auth/v1/admin/users?per_page=1`, { headers: svcHeaders(c.service) });
  add('Supabase', 'Criar contas de participantes (Auth)', au.ok ? 'ok' : 'falta', au.ok ? '' : 'O Supabase Auth recusou a chave de serviço (' + au.status + '). Confirma SUPABASE_SERVICE_ROLE_KEY.');
  // 7. Resend
  if (env.RESEND_API_KEY) {
    const rr = await fetch('https://api.resend.com/domains', { headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY } });
    if (rr.ok) {
      const j = await rr.json(); const list = j.data || [];
      const m = /<([^>]+)>/.exec(from); const addr = (m ? m[1] : from).trim(); const dom = addr.split('@')[1] || '';
      const d = list.find(x => x.name === dom);
      add('Resend', 'Chave do Resend', 'ok');
      add('Resend', 'Domínio do remetente (' + dom + ')', d && d.status === 'verified' ? 'ok' : 'falta', d ? (d.status === 'verified' ? '' : 'O domínio existe mas está "' + d.status + '". Termina a verificação DNS no Resend (Domains).') : 'O domínio "' + dom + '" não está no Resend. Adiciona-o em resend.com > Domains e cria os registos DNS, ou muda RESEND_FROM_EMAIL para um domínio já verificado.');
    } else if (rr.status === 401 || rr.status === 403) {
      add('Resend', 'Chave do Resend', 'aviso', 'A chave não pode listar domínios (normal se for uma chave só de envio). Não foi possível confirmar o domínio do remetente: faz um teste real em Jornada > Pessoas e acessos.');
    } else add('Resend', 'Chave do Resend', 'falta', 'O Resend respondeu ' + rr.status + '. Confirma a chave.');
  }
  return json({ ok: true, checks });
}
