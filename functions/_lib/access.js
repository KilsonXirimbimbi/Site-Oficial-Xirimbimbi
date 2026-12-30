// Criação de contas e envio do e-mail de acesso. Um único caminho para tudo:
// painel (conceder acesso), recuperação de palavra-passe e compras da Hotmart.
// O e-mail é sempre enviado pelo Resend (nunca pelo SMTP do Supabase Auth).
import { cfg, rest, svcHeaders } from './supabase.js';
import { emailHtml } from './marca.js';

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
export async function generateLink(env, { type, email, name, redirectTo }) {
  const c = cfg(env);
  const r = await fetch(`${c.url}/auth/v1/admin/generate_link`, {
    method: 'POST', headers: { ...svcHeaders(c.service), 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, email, redirect_to: redirectTo || redirectUrl(env), data: { ...(name ? { display_name: name } : {}), ...(type === 'invite' ? { password_set: false } : {}) } })
  });
  const data = await readJson(r);
  if (!r.ok || !data || !data.action_link) return { ok: false, status: r.status, detail: (data && (data.msg || data.message || data.error_description)) || '' };
  return { ok: true, code: data.email_otp || '', link: data.action_link, user: data.user || null, name: data.user_metadata?.display_name || data.user_metadata?.full_name || '' };
}

// LINK_VALIDADE tem de ser igual ao "Email OTP Expiration" do Supabase (predefinido: 3600 s).
const COPY = {
  invite: { subject: 'O seu acesso está pronto', intro: () => 'O seu acesso a xirimbimbi.com já está preparado. Para entrar pela primeira vez, clique no botão e crie a sua palavra-passe.', button: 'Criar a minha palavra-passe', after: v => `Este link é válido durante ${v} e só funciona uma vez. Se expirar, abra-o na mesma: aparece a opção de receber um novo neste e-mail (até 3 por hora).` },
  recovery: { subject: 'O seu novo link de acesso', intro: () => 'Aqui está o seu novo link. O anterior deixou de funcionar.', button: 'Criar a minha palavra-passe', after: v => `Válido durante ${v}, uma única vez. Pode pedir até 3 links por hora.` },
  existing: { subject: 'O seu acesso está activo', intro: () => 'O seu acesso à Jornada do Criador está activo. Entre com o seu e-mail. Se não se lembra da palavra-passe, crie uma nova pelo botão.', button: 'Entrar na Jornada', after: v => `O link é válido durante ${v}.` }
};

// Verdadeiro quando a pessoa ainda não criou palavra-passe (ou nunca entrou).
async function isFirstAccess(env, email) {
  try {
    const id = await findUserId(env, email); if (!id) return false;
    const c = cfg(env), r = await fetch(`${c.url}/auth/v1/admin/users/${id}`, { headers: svcHeaders(c.service) });
    if (!r.ok) return false;
    const u = await r.json(), flag = (u.user_metadata || {}).password_set;
    return flag !== true && (flag === false || !u.last_sign_in_at);
  } catch { return false; }
}

export async function sendAccessEmail(env, { email, actionLink, code, name, kind }) {
  const key = env.RESEND_API_KEY || '';
  if (!key) throw new Error('resend_not_configured');
  const raw = env.RESEND_FROM_EMAIL || 'no-reply@xirimbimbi.com';
  const from = raw.includes('<') ? raw : `Xirimbimbi <${raw}>`;
  if (kind === 'existing' && await isFirstAccess(env, email)) kind = 'invite';
  const t = COPY[kind] || COPY.recovery;
  const hello = name ? `Olá, ${esc(name)}.` : 'Olá, cria!';
  const prazo = env.LINK_VALIDADE || '1 hora';
  const ola = name ? 'Olá, ' + name + '.' : 'Olá, cria!';
  // Cada situação tem o seu assunto e a sua mensagem, com código ou com ligação.
  const M = {
    invite: ['Cria a tua palavra-passe', 'O teu acesso está preparado. Falta só criares a tua palavra-passe.', 'Criar palavra-passe'],
    recovery: ['Redefinir a palavra-passe', 'Pediste para redefinir a tua palavra-passe.', 'Redefinir palavra-passe'],
    existing: ['O teu acesso à Jornada está activo', 'A Jornada do Criador já está na tua conta. Se não te lembras da palavra-passe, podes criar uma nova.', 'Entrar na Jornada']
  };
  const [assunto, intro, rotulo] = M[kind] || M.recovery;
  const fecho = code ? `O código dura ${prazo} e só funciona uma vez.` : `A ligação dura ${prazo} e só funciona uma vez.`;
  const text = `${ola}\n\n${intro}\n\n${code ? 'O teu código: ' + code : rotulo + ': ' + actionLink}\n\n${fecho}`;
  const corpo = code ? emailHtml(`${ola}\n\n${intro}\n\nO teu código:\n\n${code}\n\n${fecho}`, undefined, assunto) : emailHtml(`${ola}\n\n${intro}\n\n${fecho}`, { t: rotulo, url: actionLink }, assunto);
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [email], subject: assunto, html: corpo, text }) });
  const data = await readJson(r);
  if (!r.ok) throw new Error('resend_' + r.status + ':' + String((data && (data.message || data.name)) || 'send_failed').slice(0, 160));
  return data;
}

export const emailErrorCode = msg => (msg === 'resend_not_configured' ? 'resend_config' : String(msg).startsWith('resend_') ? 'email_envio' : null);
