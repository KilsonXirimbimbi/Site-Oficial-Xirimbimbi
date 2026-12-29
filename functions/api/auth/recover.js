// Recuperação de palavra-passe via Resend. Resposta igual para contas existentes e inexistentes
// (evita descobrir que e-mails têm conta). Limitada por IP e por conta.
import { json } from '../../_lib/supabase.js';
import { sameOrigin, clientKey, rateLimit } from '../../_lib/security.js';
import { EMAIL_RE, findUserId, generateLink, sendAccessEmail } from '../../_lib/access.js';

// O pedido tem de trazer a conta feita pelo aparelho, com menos de 5 minutos.
async function provaValida(email, p) {
  const [t, n] = String(p || '').split('.');
  if (!/^\d{13}$/.test(t) || !/^\d{1,9}$/.test(n) || Math.abs(Date.now() - t) > 3e5) return false;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${email}|${t}|${n}`)));
  return !h[0] && h[1] < 4;
}

const GENERIC = { ok: true, message: 'Se este e-mail estiver registado, vai receber um código. Veja também o spam.' };

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request, env)) return json({ ok: false, error: 'origem' }, 403);
  let body; try { body = await request.json(); } catch { return json({ ok: false, error: 'pedido_invalido' }, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 160) return json({ ok: false, error: 'email_invalido' }, 400);
  if (!(await provaValida(email, body.prova))) return json({ ok: false, error: 'verificacao' }, 403);
  if (!env.RESEND_API_KEY) return json({ ok: false, error: 'email_nao_configurado' }, 503); // não depende da conta: não revela nada

  const byIp = await rateLimit(env, await clientKey(request, 'recover-ip'), 6, 900);
  if (!byIp.ok) return json({ ok: false, error: 'demasiados_pedidos' }, 429);
  const byMail = await rateLimit(env, await clientKey(new Request('https://x', { headers: { 'cf-connecting-ip': email } }), 'recover-mail'), 3, 3600);
  if (!byMail.ok) return json(GENERIC); // igual ao sucesso: não revela nada

  try {
    const userId = await findUserId(env, email);
    if (userId) {
      const link = await generateLink(env, { type: 'recovery', email });
      if (!link.ok) throw new Error('link_' + link.status);
      await sendAccessEmail(env, { email, actionLink: link.link, code: link.code, name: link.name, kind: 'recovery' });
    }
  } catch (e) {
    // Regista a causa no log do Cloudflare (sem o e-mail) e responde na mesma de forma genérica.
    console.error('recover:', String(e?.message || '').slice(0, 200));
  }
  return json(GENERIC);
}
