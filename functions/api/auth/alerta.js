// "Não fui eu": o membro avisa a equipa sobre um aparelho que não reconhece.
// Os dados do aviso vêm da base de dados, nunca do que o navegador escreve.
import { json, cfg, rest, svcHeaders } from '../../_lib/supabase.js';
import { sameOrigin, rateLimit } from '../../_lib/security.js';
import { email as enviar } from '../../_lib/envio.js';
import { enviarPush } from '../push/_push.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request, env)) return json({ ok: false }, 403);
  const c = cfg(env), token = request.headers.get('authorization') || '';
  const u = await fetch(`${c.url}/auth/v1/user`, { headers: { ...svcHeaders(c.service), Authorization: token } });
  if (!token || !u.ok) return json({ ok: false }, 401);
  const user = await u.json();
  if (!(await rateLimit(env, 'alerta:' + user.id, 5, 3600)).ok) return json({ ok: false, error: 'demasiados_pedidos' }, 429);
  let body; try { body = await request.json(); } catch { return json({ ok: false }, 400); }
  const hash = String(body.device_hash || '');
  if (!/^[0-9a-f]{64}$/.test(hash)) return json({ ok: false }, 400);
  const d = await rest(env, 'security_devices', { query: `?user_id=eq.${user.id}&device_hash=eq.${hash}&select=label,city,country,first_seen,last_seen&limit=1` });
  if (!d.ok || !d.data?.length) return json({ ok: false }, 404);
  const x = d.data[0], data = v => new Date(v).toLocaleString('pt-PT', { timeZone: 'Africa/Luanda' });
  const texto = `Um membro não reconhece uma entrada na conta.\n\nConta: ${user.email}\nAparelho: ${x.label}\nLocal: ${[x.city, x.country].filter(Boolean).join(', ') || 'desconhecido'}\nPrimeira entrada: ${data(x.first_seen)}\nÚltima entrada: ${data(x.last_seen)} (hora de Luanda)`;
  const g = await rest(env, 'journey_support_requests', { method: 'POST', prefer: 'return=minimal', body: { user_id: user.id, email: user.email, subject: 'Segurança: entrada não reconhecida', message: texto } });
  const m = await enviar(env, env.EMAIL_REPLY_TO || 'contacto@xirimbimbi.com', 'Segurança: entrada não reconhecida', texto);
  try {
    const a = await rest(env, 'admins', { query: '?select=user_id' });
    for (const adm of a.data || []) await enviarPush(env, { titulo: 'Segurança', corpo: `${user.email} não reconhece uma entrada.`, url: '/admin/', sempre: true }, adm.user_id);
  } catch (e) { console.log('alerta push:', e.message); }
  // Só diz que avisou se o aviso ficou mesmo registado ou enviado.
  return g.ok || m.ok ? json({ ok: true }) : json({ ok: false }, 500);
}
