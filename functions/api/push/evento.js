import { json } from '../canais/_comum.js';
import { configuracao, enviarPush } from './_push.js';
export async function onRequestPost({ request, env }) {
  const c = await configuracao(env);
  if (request.headers.get('x-push-segredo') !== c.segredo) return json({ erro: 'Sem permissão.' }, 403);
  const b = await request.json().catch(() => ({}));
  return json({ ok: true, enviados: await enviarPush(env, { titulo: String(b.titulo || 'Xirimbimbi').slice(0, 80), corpo: String(b.corpo || '').slice(0, 150), url: String(b.url || '/admin/').slice(0, 200) }, b.para) });
}
