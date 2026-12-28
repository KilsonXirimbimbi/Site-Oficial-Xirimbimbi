import { json, db } from '../canais/_comum.js';
import { configuracao } from './_push.js';
export async function onRequestPost({ request, env }) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const r = token && await fetch(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + token } });
  if (!r || !r.ok) return json({ erro: 'Entra de novo na tua conta.' }, 401);
  const user = await r.json(), b = await request.json().catch(() => ({})), s = b.sub;
  try {
    // Desligar este aparelho: só apaga a subscrição da própria pessoa.
    if (typeof b.sair === 'string') {
      const d = await db(env, '/rest/v1/push_subs?endpoint=eq.' + encodeURIComponent(b.sair) + '&user_id=eq.' + encodeURIComponent(user.id), { method: 'DELETE' });
      return d.ok ? json({ ok: true }) : json({ erro: 'Não foi possível desligar.' }, 500);
    }
    if (!s) return json({ chave: (await configuracao(env)).publica });
    if (!/^https:\/\//.test(s.endpoint || '') || !s.keys?.p256dh || !s.keys?.auth) return json({ erro: 'Subscrição inválida.' }, 400);
    const g = await db(env, '/rest/v1/push_subs?on_conflict=endpoint', { method: 'POST', prefer: 'resolution=merge-duplicates', body: { endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, user_id: user.id } });
    return g.ok ? json({ ok: true }) : json({ erro: 'Não foi possível guardar.' }, 500);
  } catch (e) { return json({ erro: String(e.message) }, 500); }
}
