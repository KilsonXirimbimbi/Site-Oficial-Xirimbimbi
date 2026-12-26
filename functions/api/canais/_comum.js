// Funções partilhadas pelos canais. Os segredos só existem aqui, no servidor.
export const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const config = env => ({
  waToken: env.WHATSAPP_ACCESS_TOKEN || env.WHATSAPP_TOKEN,
  waPhone: env.WHATSAPP_PHONE_NUMBER_ID || env.WHATSAPP_PHONE_ID,
  waVersao: env.WHATSAPP_API_VERSION,
  waVerify: env.WHATSAPP_VERIFY_TOKEN,
  waSecret: env.WHATSAPP_APP_SECRET,
  gId: env.GOOGLE_CLIENT_ID, gSecret: env.GOOGLE_CLIENT_SECRET, gRefresh: env.GOOGLE_REFRESH_TOKEN, gDe: env.GMAIL_REMETENTE
});

export async function db(env, caminho, { method = 'GET', body, prefer } = {}) {
  const k = env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(env.SUPABASE_URL + caminho, { method, headers: { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* sem corpo */ }
  return { ok: r.ok, status: r.status, j };
}

// Só passa um administrador com sessão válida (inclui a verificação em dois passos).
export async function exigirAdmin(request, env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return { erro: json({ erro: 'Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no Cloudflare.' }, 500) };
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const r = token && await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + token } });
  if (!r || !r.ok) return { erro: json({ erro: 'Sessão inválida. Sai e entra de novo.' }, 401) };
  const user = await r.json();
  let aal = 'aal1'; try { aal = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal || aal; } catch { /* mantém aal1 */ }
  const a = await db(env, '/rest/v1/rpc/admin_session_ok', { method: 'POST', body: { p_user: user.id, p_aal: aal } });
  if (a.j !== true) return { erro: json({ erro: 'Sem permissão.' }, 403) };
  return { user };
}

export async function tokenGoogle(env) {
  const c = config(env);
  if (!c.gId || !c.gSecret || !c.gRefresh) throw new Error('Google não configurado: faltam GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET ou GOOGLE_REFRESH_TOKEN no Cloudflare.');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.gId, client_secret: c.gSecret, refresh_token: c.gRefresh, grant_type: 'refresh_token' }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const causa = { unauthorized_client: 'O GOOGLE_REFRESH_TOKEN foi criado com outro Client ID. Gera um novo com o teu próprio Client ID e Secret.', invalid_grant: 'O GOOGLE_REFRESH_TOKEN expirou ou foi revogado. Gera um novo.', invalid_client: 'GOOGLE_CLIENT_ID ou GOOGLE_CLIENT_SECRET errados no Cloudflare.' }[j.error] || ''; throw new Error('O Google recusou a autorização (' + (j.error || r.status) + '). ' + causa); }
  return j.access_token;
}

export const soDigitos = s => String(s || '').replace(/\D/g, '');
// Número angolano escrito sem indicativo recebe 244.
export const numeroWa = s => { const d = soDigitos(s).replace(/^00/, ''); return d.length === 9 && d[0] === '9' ? '244' + d : d; };
