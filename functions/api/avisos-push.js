import { json, db } from './canais/_comum.js';
import { enviarPush } from './push/_push.js';
// Respeita a escolha do membro. Sem tabela ou sem escolha guardada, o aviso segue.
async function quer(env, user, campo) {
  const r = await db(env, '/rest/v1/notificacao_prefs?select=' + campo + '&user_id=eq.' + encodeURIComponent(user));
  return !(r.ok && r.j?.[0]?.[campo] === false);
}
// Envia uma só vez cada aviso de convite pendente. Não recebe dados de quem chama.
export async function enviarPendentes(env) {
  const r = await db(env, '/rest/v1/avisos_convite?push=is.false', { method: 'PATCH', prefer: 'return=representation', body: { push: true } });
  for (const a of (r.ok && r.j) || []) if (await quer(env, a.user_id, 'convites')) await enviarPush(env, { titulo: 'Usaram o teu código', corpo: a.texto, url: '/jornada/' }, a.user_id);
  const k = await db(env, '/rest/v1/comentario_avisos?push=is.false', { method: 'PATCH', prefer: 'return=representation', body: { push: true } });
  const n = await db(env, '/rest/v1/xiri_notificacoes?push=is.false', { method: 'PATCH', prefer: 'return=representation', body: { push: true } });
  const adm = await db(env, '/rest/v1/admins?select=user_id');
  const admins = new Set(((adm.ok && adm.j) || []).map(a => a.user_id));
  for (const a of (k.ok && k.j) || []) await enviarPush(env, { titulo: 'Comentários', corpo: a.texto, url: admins.has(a.user_id) ? '/admin/?ver=comentarios' : '/jornada/' }, a.user_id);
  for (const a of (n.ok && n.j) || []) if (admins.has(a.user_id) || await quer(env, a.user_id, 'mensagens')) await enviarPush(env, { titulo: 'Xirimbimbi', corpo: a.texto, url: admins.has(a.user_id) ? '/admin/?ver=mensagens' : '/jornada/' }, a.user_id);
}
export async function onRequestPost({ env }) {
  try { await enviarPendentes(env); } catch (e) { console.log('avisos:', e.message); }
  return json({ ok: true });
}
