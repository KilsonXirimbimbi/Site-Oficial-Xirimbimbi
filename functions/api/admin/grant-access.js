// Adicionar uma pessoa à Jornada / conceder acesso manualmente.
// A sessão de administrador é validada no servidor. O acesso só é activado depois de o e-mail ter
// sido enviado, EXCEPTO quando o administrador pede expressamente "sem e-mail" (plano B): nesse caso
// o acesso é concedido e o link seguro é devolvido ao painel para ser enviado por outro meio.
import { json, rest, cfg } from '../../_lib/supabase.js';
import { sameOrigin, rateLimit } from '../../_lib/security.js';
import { enviarPush } from '../push/_push.js';
import { EMAIL_RE, findUserId, generateLink, sendAccessEmail, emailErrorCode } from '../../_lib/access.js';

function jwtAal(token) {
  try { const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); const c = JSON.parse(atob(p.padEnd(Math.ceil(p.length / 4) * 4, '='))); return c.aal === 'aal2' ? 'aal2' : 'aal1'; }
  catch { return 'aal1'; }
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request, env)) return json({ ok: false, error: 'origem' }, 403);
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ ok: false, error: 'sem_sessao' }, 401);
  let c; try { c = cfg(env); } catch { return json({ ok: false, error: 'config' }, 500); }

  const meRes = await fetch(`${c.url}/auth/v1/user`, { headers: { apikey: c.anon || c.service, Authorization: 'Bearer ' + token } });
  if (!meRes.ok) return json({ ok: false, error: 'sessao_invalida' }, 401);
  const me = await meRes.json();
  const check = await rest(env, 'rpc/admin_session_ok', { method: 'POST', body: { p_user: me.id, p_aal: jwtAal(token) } });
  if (check.status === 404) return json({ ok: false, error: 'migracao_em_falta' }, 503);
  if (!check.ok) return json({ ok: false, error: 'chave_servico', detail: check.status }, 502);
  if (check.data !== true) return json({ ok: false, error: 'sem_permissao' }, 403);
  const lim = await rateLimit(env, 'grant:' + me.id, 60, 3600);
  if (!lim.ok) return json({ ok: false, error: 'limite' }, 429);

  let b; try { b = await request.json(); } catch { return json({ ok: false, error: 'formato' }, 400); }
  const email = String(b.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 160) return json({ ok: false, error: 'email' }, 400);
  const name = String(b.name || '').trim().slice(0, 120);
  const sendEmail = b.send_email !== false;
  const reference = String(b.order_ref || '').trim().slice(0, 60) || ('manual-' + new Date().toISOString().slice(0, 10));
  const source = b.order_ref ? 'angola_order' : 'manual';
  if (b.order_ref) {
    const o = await rest(env, 'orders', { query: `?select=payment_status&ref=eq.${encodeURIComponent(reference)}&limit=1` });
    if (!o.ok || !o.data?.length) return json({ ok: false, error: 'encomenda_inexistente' }, 404);
    if (o.data[0].payment_status !== 'pago') return json({ ok: false, error: 'pagamento_nao_confirmado' }, 409);
  }

  try {
    let userId = await findUserId(env, email);
    const existing = !!userId;
    const link = await generateLink(env, { type: existing ? 'recovery' : 'invite', email, name });
    if (!link.ok) return json({ ok: false, error: 'link', detail: link.status + (link.detail ? ': ' + link.detail : '') }, 502);
    userId = userId || link.user?.id;
    if (!userId) return json({ ok: false, error: 'utilizador' }, 502);

    let emailSent = false;
    if (sendEmail) {
      await sendAccessEmail(env, { email, actionLink: link.link, name, kind: existing ? 'existing' : 'invite' });
      emailSent = true;
    }
    const grant = await rest(env, 'journey_entitlements', { method: 'POST', prefer: 'resolution=merge-duplicates,return=representation', query: '?on_conflict=user_id,source,external_reference', body: { user_id: userId, source, external_reference: reference, status: 'active', granted_by: me.id } });
    if (!grant.ok) return json({ ok: false, error: 'acesso', detail: grant.status, email_sent: emailSent }, 502);
    await rest(env, 'audit_log', { method: 'POST', prefer: 'return=minimal', body: { actor: me.id, action: 'grant_access', entity: 'journey_entitlements', entity_id: userId, details: { source, reference, new_account: !existing, email_sent: emailSent, link_shown_to_admin: !sendEmail } } });
    // Só chega a quem já activou os avisos num dispositivo.
    let avisos = 0; try { avisos = await enviarPush(env, { titulo: 'A Jornada do Criador', corpo: 'O teu acesso está activo. Entra quando quiseres.', url: '/jornada/' }, userId); } catch (e) { console.log('push:', e.message); }
    const out = { avisos, ok: true, invited: !existing, email_sent: emailSent, user_id: userId };
    if (!sendEmail) out.action_link = link.link; // só quando o administrador escolheu "sem e-mail"
    return json(out);
  } catch (e) {
    const msg = String(e?.message || '');
    const code = emailErrorCode(msg);
    if (code === 'resend_config') return json({ ok: false, error: 'resend_config' }, 503);
    if (code) return json({ ok: false, error: 'email_envio', detail: msg.slice(0, 200) }, 502);
    console.error('grant-access:', msg);
    return json({ ok: false, error: 'servidor', detail: msg.slice(0, 160) }, 500);
  }
}
