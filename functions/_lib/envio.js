import { emailHtml } from './marca.js';
// Funções comuns: confirmar administrador, enviar e-mail e guardar no histórico.
export const erro = (m, s = 400) => Response.json({ erro: m }, { status: s });
export const cab = env => ({ apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' });

export async function admin(request, env) {
  const u = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: request.headers.get('Authorization') || '' } });
  if (!u.ok) return null;
  const { id } = await u.json();
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/admins?user_id=eq.${id}&select=user_id`, { headers: cab(env) });
  return r.ok && (await r.json()).length ? id : null;
}

// Devolve { ok: true } ou { ok: false, motivo } com o erro real do Resend.
export async function email(env, para, assunto, texto, anexo) {
  if (!env.RESEND_API_KEY) return { ok: false, motivo: 'Falta a variável RESEND_API_KEY no Cloudflare.' };
  const bruto = env.RESEND_FROM_EMAIL || env.EMAIL_FROM || env.RESEND_FROM || env.MAIL_FROM || 'apoio@xirimbimbi.com';
  const from = bruto.includes('<') ? bruto : `Xirimbimbi <${bruto}>`;
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [para], html: emailHtml(texto, undefined, assunto), ...(anexo ? { attachments: [anexo] } : {}), reply_to: env.EMAIL_REPLY_TO || 'contacto@xirimbimbi.com', subject: assunto, text: texto }) });
    if (r.ok) return { ok: true };
    const j = await r.json().catch(() => ({}));
    return { ok: false, motivo: `Resend ${r.status}: ${j.message || 'sem detalhe'} (remetente: ${from})` };
  } catch (e) { return { ok: false, motivo: 'Sem ligação ao Resend: ' + e.message }; }
}

export async function registar(env, linha) {
  await fetch(`${env.SUPABASE_URL}/rest/v1/respostas_enviadas`, { method: 'POST', headers: cab(env), body: JSON.stringify(linha) }).catch(() => {});
  if (linha.contacto) await fetch(`${env.SUPABASE_URL}/rest/v1/interactions`, { method: 'POST', headers: cab(env), body: JSON.stringify({ contact_id: linha.contacto, channel: linha.canal, direction: 'saida', body: linha.texto.slice(0, 4000) }) }).catch(() => {});
}

export const assinar = t => `Olá, meu cria.\n\n${t}\n\nCom toda a satisfação,\nXirimbimbi`;
