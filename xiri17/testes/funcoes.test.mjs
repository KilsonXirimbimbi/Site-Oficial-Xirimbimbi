// Testes das funções do servidor (Cloudflare Pages Functions) com Supabase e Resend SIMULADOS.
// Verificam a lógica (permissões, limites, e-mails, idempotência). NÃO testam o Supabase/Resend/Hotmart reais.
// Uso (na raiz do projecto):  node testes/funcoes.test.mjs
import { onRequestPost as grant } from '../functions/api/admin/grant-access.js';
import { onRequestPost as recover } from '../functions/api/auth/recover.js';
import { onRequestPost as form } from '../functions/api/form.js';
import { onRequestPost as hotmart } from '../functions/api/hotmart.js';
import { onRequestGet as health } from '../functions/api/admin/health.js';

const SUPA = 'https://proj.supabase.co';
let S, resendFail, limitAfter;
const reset = () => { S = { t: { contacts: [], interactions: [], journey_entitlements: [], webhook_events: [], financial_transactions: [], audit_log: [], orders: [], admins: [{ user_id: 'A' }], products: [{ id: 'P1', kind: 'journey', hotmart_product_id: '777' }] }, users: [{ id: 'U1', email: 'ana@ex.com' }], mail: [], links: [], hits: {}, seen: [] }; resendFail = false; limitAfter = 1000; };
const ENV = { SUPABASE_URL: SUPA, SUPABASE_SERVICE_ROLE_KEY: 'a.b.c', SUPABASE_ANON_KEY: 'anon', RESEND_API_KEY: 're_x', RESEND_FROM_EMAIL: 'Xirimbimbi <no-reply@xirimbimbi.com>', SITE_URL: 'https://xirimbimbi.com', HOTMART_HOTTOK: 'tok123' };
const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const parseQ = u => { const q = {}; for (const [k, v] of u.searchParams) q[k] = v; return q; };
const rows = (t, q) => { let r = S.t[t] || []; for (const [k, v] of Object.entries(q)) { if (['select', 'limit', 'on_conflict', 'order'].includes(k)) continue; if (v.startsWith('eq.')) r = r.filter(x => String(x[k]) === v.slice(3)); else if (v.startsWith('in.(')) r = r.filter(x => v.slice(4, -1).split(',').includes(String(x[k]))); } return r; };

globalThis.fetch = async (input, init = {}) => {
  const u = new URL(typeof input === 'string' ? input : input.url), m = (init.method || 'GET').toUpperCase(), h = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  S.seen.push({ m, p: u.pathname, h });
  if (u.host === 'api.resend.com') {
    if (u.pathname === '/emails') { if (resendFail) return J({ name: 'validation_error', message: 'domain is not verified' }, 403); const b = JSON.parse(init.body); S.mail.push(b); return J({ id: 'm' + S.mail.length }); }
    return J({ data: [{ name: 'xirimbimbi.com', status: 'verified' }] });
  }
  const p = u.pathname;
  if (p === '/auth/v1/user') { const t = (h.authorization || '').replace('Bearer ', ''); return t === 'tok-admin' ? J({ id: 'A' }) : t === 'tok-user' ? J({ id: 'U1' }) : J({}, 401); }
  if (p === '/auth/v1/admin/generate_link') { const b = JSON.parse(init.body); let us = S.users.find(x => x.email === b.email); if (b.type === 'invite' && !us) { us = { id: 'N' + (S.users.length + 1), email: b.email }; S.users.push(us); } S.links.push(b.type); return J({ action_link: 'https://proj.supabase.co/auth/v1/verify?token=T&type=' + b.type, user: us }); }
  if (p === '/auth/v1/admin/users') return J({ users: S.users });
  if (p.startsWith('/storage/v1/bucket/')) return J({ id: 'site-media' });
  if (p === '/rest/v1/rpc/admin_session_ok') { const b = JSON.parse(init.body); return J(S.t.admins.some(a => a.user_id === b.p_user)); }
  if (p === '/rest/v1/rpc/admin_find_user') { const b = JSON.parse(init.body); const us = S.users.find(x => x.email === b.p_email); return J(us ? us.id : null); }
  if (p === '/rest/v1/rpc/rate_limit_hit') { const b = JSON.parse(init.body); S.hits[b.p_key] = (S.hits[b.p_key] || 0) + 1; return J(S.hits[b.p_key] <= Math.min(b.p_limit, limitAfter)); }
  if (p.startsWith('/rest/v1/')) {
    const t = p.replace('/rest/v1/', ''), q = parseQ(u); if (!S.t[t]) return J({ code: 'PGRST205', message: 'no table' }, 404);
    if (m === 'GET') return J(rows(t, q).slice(0, q.limit ? +q.limit : 1000));
    if (m === 'POST') { const b = JSON.parse(init.body); const pf = h.prefer || '';
      if (t === 'webhook_events' && S.t[t].some(x => x.event_id === b.event_id)) return J({ code: '23505' }, 409);
      if (t === 'financial_transactions' && S.t[t].some(x => x.external_reference === b.external_reference && x.transaction_type === b.transaction_type)) return new Response(null, { status: 201 });
      if (t === 'journey_entitlements') { const ex = S.t[t].find(x => x.user_id === b.user_id && x.source === b.source && x.external_reference === b.external_reference); if (ex) { if (pf.includes('merge')) Object.assign(ex, b); return J([ex], 201); } }
      const row = { id: t[0] + (S.t[t].length + 1), ...b }; S.t[t].push(row); return pf.includes('minimal') ? new Response(null, { status: 201 }) : J([row], 201); }
    if (m === 'PATCH') { const b = JSON.parse(init.body); rows(t, q).forEach(r => Object.assign(r, b)); return new Response(null, { status: 204 }); }
  }
  return J({ message: 'nao simulado ' + p }, 500);
};

const req = (url, body, headers = {}, method = 'POST') => new Request('https://xirimbimbi.com' + url, { method, headers: { 'content-type': 'application/json', ...headers }, body: method === 'GET' ? undefined : JSON.stringify(body) });
const call = async (fn, r, env = ENV) => { const x = await fn({ request: r, env }); let b = null; try { b = await x.clone().json(); } catch {} return { s: x.status, b }; };
let pass = 0, fail = 0; const ok = (n, c, extra) => { c ? pass++ : fail++; console.log((c ? 'PASSOU ' : 'FALHOU ') + n + (!c && extra ? ' -> ' + JSON.stringify(extra) : '')); };
const adm = { authorization: 'Bearer tok-admin' };

// ---------- recuperação de palavra-passe ----------
reset(); let r = await call(recover, req('/api/auth/recover', { email: 'ana@ex.com' }));
ok('recover: conta existente recebe 1 e-mail, só para si', r.s === 200 && S.mail.length === 1 && S.mail[0].to[0] === 'ana@ex.com' && S.links[0] === 'recovery');
const known = r.b; reset(); r = await call(recover, req('/api/auth/recover', { email: 'ninguem@ex.com' }));
ok('recover: conta inexistente -> resposta igual e nenhum e-mail', r.s === 200 && S.mail.length === 0 && JSON.stringify(r.b) === JSON.stringify(known));
reset(); resendFail = true; r = await call(recover, req('/api/auth/recover', { email: 'ana@ex.com' }));
ok('recover: falha do Resend não revela nada (resposta genérica)', r.s === 200 && r.b.ok === true);
reset(); r = await call(recover, req('/api/auth/recover', { email: 'ana@ex.com' }), { ...ENV, RESEND_API_KEY: '' });
ok('recover: sem RESEND_API_KEY -> 503 independente da conta', r.s === 503 && r.b.error === 'email_nao_configurado');
reset(); r = await call(recover, req('/api/auth/recover', { email: 'ana@ex.com' }, { origin: 'https://site-malicioso.com' }));
ok('recover: pedido de outro site (CSRF) -> 403 e nenhum e-mail', r.s === 403 && S.mail.length === 0);
reset(); limitAfter = 3; let last; for (let i = 0; i < 8; i++) last = await call(recover, req('/api/auth/recover', { email: 'x' + i + '@ex.com' }, { 'cf-connecting-ip': '9.9.9.9' }));
ok('recover: limite por IP (6/15min) -> 429', last.s === 429, last);
reset(); for (let i = 0; i < 5; i++) await call(recover, req('/api/auth/recover', { email: 'ana@ex.com' }, { 'cf-connecting-ip': '1.1.1.' + i }));
ok('recover: limite por conta (3/hora) -> no máximo 3 e-mails', S.mail.length === 3, S.mail.length);

// ---------- conceder acesso (painel) ----------
reset(); r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com' }));
ok('grant: sem sessão -> 401', r.s === 401);
reset(); r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com' }, { authorization: 'Bearer tok-user' }));
ok('grant: utilizador que não é administrador -> 403 e sem acesso criado', r.s === 403 && S.t.journey_entitlements.length === 0 && S.mail.length === 0);
reset(); r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com', name: 'Maria <b>' }, adm));
ok('grant: pessoa nova -> conta criada, e-mail enviado, acesso activo', r.s === 200 && r.b.invited && r.b.email_sent && S.mail.length === 1 && S.mail[0].to[0] === 'nova@ex.com' && S.t.journey_entitlements[0]?.status === 'active', r);
ok('grant: nome é escapado no e-mail (sem HTML injectado)', !S.mail[0].html.includes('<b>') && S.mail[0].html.includes('&lt;b&gt;'));
reset(); r = await call(grant, req('/api/admin/grant-access', { email: 'ana@ex.com' }, adm));
ok('grant: pessoa existente -> link de recuperação, texto "já tens acesso"', r.s === 200 && !r.b.invited && S.links[0] === 'recovery' && /Já tens acesso/.test(S.mail[0].subject));
reset(); resendFail = true; r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com' }, adm));
ok('grant: Resend recusa -> erro claro e o acesso NÃO é concedido', r.s === 502 && r.b.error === 'email_envio' && S.t.journey_entitlements.length === 0, r);
reset(); resendFail = true; r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com', send_email: false }, adm));
ok('grant: plano B "sem e-mail" -> acesso concedido e link devolvido ao painel', r.s === 200 && r.b.action_link?.includes('verify') && S.mail.length === 0 && S.t.journey_entitlements[0]?.status === 'active', r);
reset(); r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com' }, adm), { ...ENV, RESEND_API_KEY: '' });
ok('grant: sem RESEND_API_KEY -> erro resend_config e sem acesso', r.s === 503 && r.b.error === 'resend_config' && S.t.journey_entitlements.length === 0);
reset(); r = await call(grant, req('/api/admin/grant-access', { email: 'mau' }, adm)); ok('grant: e-mail inválido -> 400', r.s === 400);
reset(); S.t.orders.push({ ref: 'JOR-1', payment_status: 'referencia_enviada' }); r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com', order_ref: 'JOR-1' }, adm));
ok('grant: encomenda sem pagamento confirmado -> 409', r.s === 409);
reset(); r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com' }, { ...adm, origin: 'https://outro.com' })); ok('grant: pedido de outro site -> 403', r.s === 403);
reset(); r = await call(grant, req('/api/admin/grant-access', { email: 'nova@ex.com' }, adm), { ...ENV, SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_abc' });
ok('chave sb_secret_: enviada só em apikey (sem Authorization Bearer)', r.s === 200 && S.seen.filter(x => x.p.startsWith('/rest/v1/')).every(x => x.h.apikey === 'sb_secret_abc' && !x.h.authorization));

// ---------- formulário "Falar comigo" ----------
const fbody = { nome: 'Rui', email: 'rui@ex.com', ddi: '+244', telefone: '923000111', assunto: 'Livro', mensagem: 'Olá!' };
reset(); r = await call(form, req('/api/form', fbody)); ok('form: mensagem válida guardada (contacto + interacção)', r.s === 200 && S.t.contacts.length === 1 && S.t.interactions.length === 1 && S.t.contacts[0].phone_norm === '244923000111', r);
reset(); await call(form, req('/api/form', fbody)); await call(form, req('/api/form', { ...fbody, mensagem: 'Outra' })); ok('form: mesmo telefone não duplica o contacto', S.t.contacts.length === 1 && S.t.interactions.length === 2);
reset(); r = await call(form, req('/api/form', { ...fbody, website: 'spam' })); ok('form: campo-armadilha (bots) -> ignorado sem gravar', r.s === 200 && S.t.contacts.length === 0);
reset(); r = await call(form, req('/api/form', { ...fbody, telefone: '12' })); ok('form: telefone inválido -> 400', r.s === 400);
reset(); r = await call(form, req('/api/form', fbody, { origin: 'https://outro.com' })); ok('form: pedido de outro site -> 403', r.s === 403 && S.t.contacts.length === 0);
reset(); limitAfter = 8; for (let i = 0; i < 12; i++) r = await call(form, req('/api/form', { ...fbody, telefone: '92300' + (1000 + i) }, { 'cf-connecting-ip': '5.5.5.5' })); ok('form: limite de mensagens por IP -> 429', r.s === 429);
reset(); delete S.t.contacts; r = await call(form, req('/api/form', fbody)); ok('form: falha da base de dados -> mensagem simples, sem detalhes internos', r.s === 500 && !/PGRST|table|contacts/i.test(r.b.error) && r.b.code === 'crm', r);

// ---------- Hotmart ----------
const hm = (ev, extra = {}, id) => ({ id: id || ev + '-1', event: ev, data: { product: { id: 777 }, buyer: { email: 'comprador@ex.com', name: 'Joana' }, purchase: { transaction: 'HP1', price: { value: 25000, currency_value: 'AOA' } }, ...extra } });
const hh = { 'x-hotmart-hottok': 'tok123' };
reset(); r = await call(hotmart, req('/api/hotmart', hm('PURCHASE_APPROVED'), { 'x-hotmart-hottok': 'errado' })); ok('hotmart: hottok errado -> 401 e nada gravado', r.s === 401 && S.t.webhook_events.length === 0);
reset(); r = await call(hotmart, req('/api/hotmart', hm('PURCHASE_APPROVED'), hh));
ok('hotmart: compra aprovada -> conta, acesso activo e e-mail enviado PELO RESEND ao comprador', r.s === 200 && S.mail.length === 1 && S.mail[0].to[0] === 'comprador@ex.com' && S.t.journey_entitlements[0]?.status === 'active' && S.t.webhook_events[0].status === 'processado', { r, ev: S.t.webhook_events });
ok('hotmart: não usa o SMTP do Supabase (sem /auth/v1/invite nem /recover)', !S.seen.some(x => /\/auth\/v1\/(invite|recover)$/.test(x.p)));
ok('hotmart: venda registada no financeiro (valor e moeda)', S.t.financial_transactions[0]?.amount === 25000 && S.t.financial_transactions[0]?.currency === 'AOA');
r = await call(hotmart, req('/api/hotmart', hm('PURCHASE_APPROVED'), hh)); ok('hotmart: evento repetido -> idempotente (sem 2.º e-mail)', r.b.duplicate === true && S.mail.length === 1);
reset(); resendFail = true; r = await call(hotmart, req('/api/hotmart', hm('PURCHASE_APPROVED'), hh));
ok('hotmart: e-mail falha -> 500 (a Hotmart repete) e evento em "erro"', r.s === 500 && S.t.webhook_events[0].status === 'erro', { r, ev: S.t.webhook_events });
resendFail = false; r = await call(hotmart, req('/api/hotmart', hm('PURCHASE_APPROVED'), hh)); ok('hotmart: na repetição conclui e envia o e-mail (sem duplicar acesso)', r.s === 200 && S.mail.length === 1 && S.t.journey_entitlements.length === 1 && S.t.webhook_events[0].status === 'processado');
reset(); await call(hotmart, req('/api/hotmart', hm('PURCHASE_APPROVED'), hh)); r = await call(hotmart, req('/api/hotmart', hm('PURCHASE_REFUNDED', {}, 'r1'), hh)); ok('hotmart: reembolso revoga o acesso', S.t.journey_entitlements[0].status === 'refunded');
reset(); r = await call(hotmart, req('/api/hotmart', { ...hm('PURCHASE_APPROVED'), data: { ...hm('x').data, product: { id: 999 } } }, hh)); ok('hotmart: produto não ligado -> registado como produto_sem_ligacao, sem acesso', S.t.webhook_events[0].status === 'produto_sem_ligacao' && S.t.journey_entitlements.length === 0);

// ---------- diagnóstico ----------
reset(); r = await call(health, req('/api/admin/health', null, {}, 'GET')); ok('health: sem sessão -> 401', r.s === 401);
reset(); r = await call(health, req('/api/admin/health', null, { authorization: 'Bearer tok-user' }, 'GET')); ok('health: não administrador -> 403', r.s === 403);
reset(); delete S.t.journey_settings; r = await call(health, req('/api/admin/health', null, adm, 'GET'), { ...ENV, RESEND_API_KEY: '' });
const faltas = (r.b.checks || []).filter(c => c.status === 'falta').map(c => c.label);
ok('health: aponta RESEND_API_KEY em falta e a migração v13 por executar', r.s === 200 && faltas.includes('RESEND_API_KEY') && faltas.some(l => /cartão da série/.test(l)), faltas);
ok('health: nunca devolve valores de chaves', !JSON.stringify(r.b).includes('a.b.c') && !JSON.stringify(r.b).includes('re_x'));
console.log(`\n${pass}/${pass + fail} verificações passaram.`); process.exit(fail ? 1 : 0);
