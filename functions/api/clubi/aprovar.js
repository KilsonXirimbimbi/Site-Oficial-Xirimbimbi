// O administrador autoriza um pedido em espera: cria um convite só para esse e-mail e envia a ligação.
import { json, rest, cfg } from '../../_lib/supabase.js';
import { sameOrigin } from '../../_lib/security.js';
import { findUserId } from '../../_lib/access.js';
import { enviarLigacao } from './entrar.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request, env)) return json({ ok: false, error: 'origem' }, 403);
  try {
    const c = cfg(env), t = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const u = t && await fetch(`${c.url}/auth/v1/user`, { headers: { apikey: c.anon || c.service, Authorization: 'Bearer ' + t } });
    if (!u || !u.ok) return json({ ok: false, error: 'sessao' }, 401);
    const adm = await rest(env, 'admins', { query: `?select=user_id&user_id=eq.${encodeURIComponent((await u.json()).id)}` });
    if (!adm.data?.length) return json({ ok: false, error: 'sem_permissao' }, 403);
    const id = String((await request.json()).id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, error: 'dados' }, 400);
    const p = (await rest(env, 'clubi_pedidos', { query: `?select=*&id=eq.${id}&estado=eq.espera` })).data?.[0];
    if (!p) return json({ ok: false, error: 'Este pedido já foi tratado.' }, 409);
    if (!env.RESEND_API_KEY) return json({ ok: false, error: 'O envio de e-mail não está ligado.' }, 503);
    const conv = await rest(env, 'clubi_convites', { method: 'POST', prefer: 'return=representation', body: { email: p.email, nota: 'Aprovado: ' + p.nome, max_usos: 1 } });
    if (!conv.ok) throw new Error('convite_' + conv.status);
    await enviarLigacao(env, p.email, p.nome, 'A tua entrada no CLUBI foi autorizada', 'O teu pedido foi aceite. Abre a ligação para concluíres a entrada. Só funciona uma vez.', 'Entrar no CLUBI', await findUserId(env, p.email) ? 'magiclink' : 'invite');
    const up = await rest(env, 'clubi_pedidos', { method: 'PATCH', query: `?id=eq.${id}`, body: { estado: 'pendente', forma: 'convite', convite_id: conv.data[0].id } });
    if (!up.ok) throw new Error('pedido_' + up.status);
    return json({ ok: true });
  } catch (e) {
    console.error('clubi-aprovar:', String(e?.message || '').slice(0, 200));
    return json({ ok: false, error: 'Não foi possível autorizar.' }, 500);
  }
}
