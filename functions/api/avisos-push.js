import { json, db } from './canais/_comum.js';
import { enviarPush } from './push/_push.js';
// Envia uma só vez cada aviso de convite pendente. Não recebe dados de quem chama.
export async function enviarPendentes(env) {
  const r = await db(env, '/rest/v1/avisos_convite?push=is.false', { method: 'PATCH', prefer: 'return=representation', body: { push: true } });
  for (const a of (r.ok && r.j) || []) await enviarPush(env, { titulo: 'Usaram o teu código', corpo: a.texto, url: '/jornada/' }, a.user_id);
}
export async function onRequestPost({ env }) {
  try { await enviarPendentes(env); } catch (e) { console.log('avisos:', e.message); }
  return json({ ok: true });
}
