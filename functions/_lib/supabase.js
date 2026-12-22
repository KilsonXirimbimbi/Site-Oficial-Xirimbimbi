// Utilitários partilhados pelas funções do servidor (Cloudflare Pages Functions).
// A chave de serviço (SUPABASE_SERVICE_ROLE_KEY) só existe aqui, nas variáveis do Cloudflare.
export const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

// Chaves antigas (JWT: service_role) vão em apikey + Authorization. As chaves novas (sb_secret_...)
// não são JWT: só podem ir no cabeçalho apikey.
export function svcHeaders(key) {
  return String(key).startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: 'Bearer ' + key };
}
export function keyKind(key) {
  const k = String(key || '');
  if (!k) return 'em_falta';
  if (k.startsWith('sb_secret_')) return 'sb_secret';
  if (k.startsWith('sb_publishable_')) return 'publishable_ERRADA';
  if (k.split('.').length === 3) return 'jwt';
  return 'desconhecido';
}

export function cfg(env) {
  const url = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const service = env.SUPABASE_SERVICE_ROLE_KEY || '';
  const anon = env.SUPABASE_ANON_KEY || '';
  if (!url || !service) throw new Error('config');
  return { url, service, anon };
}

export async function rest(env, path, { method = 'GET', body, prefer, query = '' } = {}) {
  const c = cfg(env);
  const headers = { ...svcHeaders(c.service), 'Content-Type': 'application/json' };
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(`${c.url}/rest/v1/${path}${query}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  return { ok: r.ok, status: r.status, data };
}

export async function auth(env, path, body) {
  const c = cfg(env);
  const r = await fetch(`${c.url}/auth/v1/${path}`, {
    method: 'POST',
    headers: { ...svcHeaders(c.service), 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  return { ok: r.ok, status: r.status, data };
}

// Comparação em tempo constante (evita descobrir o segredo por diferenças de tempo).
export async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(a || ''))),
    crypto.subtle.digest('SHA-256', enc.encode(String(b || '')))
  ]);
  const ax = new Uint8Array(x), ay = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < ax.length; i++) diff |= ax[i] ^ ay[i];
  return diff === 0 && String(a || '') !== '';
}
