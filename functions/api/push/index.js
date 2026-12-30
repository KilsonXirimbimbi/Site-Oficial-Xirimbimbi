import { json, db, exigirAdmin } from '../canais/_comum.js';
import { configuracao, enviarPush } from './_push.js';
export async function onRequestPost({ request, env }) {
  const a = await exigirAdmin(request, env); if (a.erro) return a.erro;
  const b = await request.json().catch(() => ({}));
  try {
    if (b.accao === 'guardar') {
      const s = b.sub || {};
      if (!/^https:\/\//.test(s.endpoint || '') || !s.keys?.p256dh || !s.keys?.auth) return json({ erro: 'Subscrição inválida.' }, 400);
      const r = await db(env, '/rest/v1/push_subs?on_conflict=endpoint', { method: 'POST', prefer: 'resolution=merge-duplicates', body: { endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth } });
      return r.ok ? json({ ok: true }) : json({ erro: 'Não foi possível guardar.' }, 500);
    }
    if (b.accao === 'testar') return json({ ok: true, enviados: await enviarPush(env, { titulo: 'Xirimbimbi', corpo: 'As notificações estão a funcionar.', sempre: true }) });
    return json({ ok: true, chave: (await configuracao(env)).publica });
  } catch (e) { return json({ erro: String(e.message) }, 500); }
}
