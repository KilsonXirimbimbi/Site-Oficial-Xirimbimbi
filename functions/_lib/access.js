// Criação de contas e envio do e-mail de acesso. Um único caminho para tudo:
// painel (conceder acesso), recuperação de palavra-passe e compras da Hotmart.
// O e-mail é sempre enviado pelo Resend (nunca pelo SMTP do Supabase Auth).
import { cfg, rest, svcHeaders } from './supabase.js';

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const redirectUrl = env => (env.SITE_URL || 'https://xirimbimbi.com').replace(/\/+$/, '') + '/jornada/';
const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function readJson(r) { const t = await r.text(); try { return t ? JSON.parse(t) : null; } catch { return { message: t }; } }

// Localiza um utilizador pelo e-mail (primeiro pela função SQL; se não existir, percorre a lista).
export async function findUserId(env, email) {
  const r = await rest(env, 'rpc/admin_find_user', { method: 'POST', body: { p_email: email } });
  if (r.ok) return r.data || null;
  const c = cfg(env);
  for (let page = 1; page <= 20; page++) {
    const x = await fetch(`${c.url}/auth/v1/admin/users?page=${page}&per_page=500`, { headers: svcHeaders(c.service) });
    if (!x.ok) throw new Error('auth_users_' + x.status);
    const j = await x.json(); const users = Array.isArray(j) ? j : (j.users || []);
    const f = users.find(u => (u.email || '').toLowerCase() === email);
    if (f) return f.id;
    if (users.length < 500) return null;
  }
  throw new Error('user_search_limit');
}

// type: 'invite' (conta nova) | 'recovery' (conta existente). Gera o link mas NÃO envia nada.
export async function generateLink(env, { type, email, name }) {
  const c = cfg(env);
  const r = await fetch(`${c.url}/auth/v1/admin/generate_link`, {
    method: 'POST', headers: { ...svcHeaders(c.service), 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, email, redirect_to: redirectUrl(env), data: name ? { display_name: name } : {} })
  });
  const data = await readJson(r);
  if (!r.ok || !data || !data.action_link) return { ok: false, status: r.status, detail: (data && (data.msg || data.message || data.error_description)) || '' };
  return { ok: true, link: data.action_link, user: data.user || null };
}

const COPY = {
  invite: { subject: 'O teu acesso à Jornada do Criador', intro: 'Foi criado um acesso para ti à Jornada do Criador. Para definires a tua palavra-passe e entrares, utiliza o botão abaixo.', button: 'Definir palavra-passe' },
  existing: { subject: 'Já tens acesso à Jornada do Criador', intro: 'O teu acesso à Jornada do Criador está activo. Entra com o teu e-mail. Se não te lembras da palavra-passe, podes definir uma nova pelo botão abaixo.', button: 'Entrar na Jornada' },
  recovery: { subject: 'Recupera o acesso à Jornada do Criador', intro: 'Recebemos um pedido para recuperares o acesso à tua conta. Podes definir uma nova palavra-passe pelo botão abaixo.', button: 'Definir nova palavra-passe' }
};

export async function sendAccessEmail(env, { email, actionLink, name, kind }) {
  const key = env.RESEND_API_KEY || '';
  if (!key) throw new Error('resend_not_configured');
  const raw = env.RESEND_FROM_EMAIL || 'no-reply@xirimbimbi.com';
  const from = raw.includes('<') ? raw : `Xirimbimbi <${raw}>`;
  const t = COPY[kind] || COPY.recovery;
  const hello = name ? `Olá ${esc(name)},` : 'Olá, cria!';
  const html = `<!doctype html><html lang="pt"><body style="margin:0;background:#2a1700;color:#f7f4ef;font-family:Arial,sans-serif;padding:32px"><div style="max-width:560px;margin:auto;background:#38251f;padding:32px;border-radius:12px"><p style="letter-spacing:4px;font-size:12px;margin:0 0 18px">XIRIMBIMBI</p><h1 style="font-size:26px;margin:0 0 18px">A Jornada do Criador</h1><p>${hello}</p><p>${t.intro}</p><p style="margin:30px 0"><a href="${esc(actionLink)}" style="background:#e7bd48;color:#261914;text-decoration:none;padding:15px 24px;font-weight:bold;border-radius:999px;display:inline-block">${t.button}</a></p><p style="font-size:13px;opacity:.8">Se não pediste esta mensagem, podes ignorá-la. Por segurança, não partilhes este link.</p></div></body></html>`;
  const text = `${name ? 'Olá ' + name + ',' : 'Olá, cria!'}\n\n${t.intro}\n\n${actionLink}\n\nSe não pediste esta mensagem, ignora-a. Não partilhes este link.\nXirimbimbi`;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [email], subject: t.subject, html, text }) });
  const data = await readJson(r);
  if (!r.ok) throw new Error('resend_' + r.status + ':' + String((data && (data.message || data.name)) || 'send_failed').slice(0, 160));
  return data;
}

export const emailErrorCode = msg => (msg === 'resend_not_configured' ? 'resend_config' : String(msg).startsWith('resend_') ? 'email_envio' : null);
