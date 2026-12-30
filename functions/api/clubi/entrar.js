// Pedido de entrada no CLUBI. As regras (convite, vagas, YouTube) são validadas no Supabase (clubi_pedir);
// a entrada só se conclui quando a própria pessoa abre a ligação enviada para o e-mail (clubi_concluir).
import { json, rest, cfg, svcHeaders } from '../../_lib/supabase.js';
import { sameOrigin, clientKey, rateLimit } from '../../_lib/security.js';
import { EMAIL_RE, findUserId, generateLink } from '../../_lib/access.js';
import { emailHtml } from '../../_lib/marca.js';

const MENSAGENS = {
  dados: 'Confirma o nome e o e-mail.', convite_invalido: 'Esse convite não é válido ou já expirou.', convite_usado: 'Esse convite já foi usado.',
  fechadas: 'As inscrições estão fechadas. Volta na próxima abertura.', sem_vagas: 'As vagas desta abertura já se esgotaram.',
  canal: 'Escreve o nome ou a ligação do teu canal do YouTube.', canal_usado: 'Esse canal já está associado a outra conta.'
};
const texto = (v, n) => String(v ?? '').trim().slice(0, n);

export async function enviarLigacao(env, email, nome, assunto, frase, botao, type) {
  const destino = (env.SITE_URL || 'https://xirimbimbi.com').replace(/\/+$/, '') + '/clubi/membros/';
  const link = await generateLink(env, { type, email, name: nome, redirectTo: destino });
  if (!link.ok) throw new Error('link_' + link.status);
  const corpo = `Olá, ${nome}.\n\n${frase}`;
  const from = String(env.RESEND_FROM_EMAIL || 'no-reply@xirimbimbi.com');
  const e = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: from.includes('<') ? from : `Xirimbimbi <${from}>`, to: [email], subject: assunto, text: corpo + '\n\n' + link.link, html: emailHtml(corpo, { t: botao, url: link.link }, assunto) }) });
  if (!e.ok) throw new Error('resend_' + e.status);
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request, env)) return json({ ok: false, error: 'Pedido recusado.' }, 403);
  let b; try { b = await request.json(); } catch { return json({ ok: false, error: 'Pedido inválido.' }, 400); }
  if (b.sitio) return json({ ok: true }); // armadilha para robôs
  const lim = await rateLimit(env, await clientKey(request, 'clubi-entrar'), 8, 900);
  if (!lim.ok) return json({ ok: false, error: 'Demasiados pedidos. Tenta daqui a 15 minutos.' }, 429);

  try {
    // Ligação de entrada para quem já é membro. Resposta igual exista ou não.
    if (b.forma === 'ligacao') {
      const email = texto(b.email, 160).toLowerCase();
      if (!EMAIL_RE.test(email)) return json({ ok: false, error: 'Confirma o e-mail.' }, 400);
      if (!env.RESEND_API_KEY) return json({ ok: false, error: 'O envio de e-mail ainda não está ligado.' }, 503);
      const m = await rateLimit(env, await clientKey(new Request('https://x', { headers: { 'cf-connecting-ip': email } }), 'clubi-mail'), 3, 3600);
      const q = await rest(env, 'clubi_membros', { query: `?select=nome&email=eq.${encodeURIComponent(email)}&estado=eq.activo` });
      if (m.ok && q.data?.[0]) await enviarLigacao(env, email, q.data[0].nome, 'A tua ligação para o CLUBI', 'Abre a ligação para entrar no CLUBI. Só funciona uma vez.', 'Entrar no CLUBI', 'magiclink');
      return json({ ok: true, email_enviado: true });
    }
    // Esqueceu a senha: ligação para a actualizar. Resposta igual exista ou não a conta.
    if (b.forma === 'senha') {
      const email = texto(b.email, 160).toLowerCase();
      if (!EMAIL_RE.test(email)) return json({ ok: false, error: 'Confirma o e-mail.' }, 400);
      if (!env.RESEND_API_KEY) return json({ ok: false, error: 'O envio de e-mail ainda não está ligado.' }, 503);
      const m = await rateLimit(env, await clientKey(new Request('https://x', { headers: { 'cf-connecting-ip': email } }), 'clubi-mail'), 3, 3600);
      if (m.ok && await findUserId(env, email)) {
        const q = await rest(env, 'clubi_membros', { query: `?select=nome&email=eq.${encodeURIComponent(email)}` });
        await enviarLigacao(env, email, q.data?.[0]?.nome || 'membro', 'Actualizar a palavra-passe', 'Pediste para actualizar a tua palavra-passe. A ligação só funciona uma vez.', 'Actualizar a senha', 'recovery');
      }
      return json({ ok: true });
    }
    // Conta existente: o e-mail vem da sessão, não do formulário.
    let sessao = null;
    const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (token) {
      const c = cfg(env), r = await fetch(`${c.url}/auth/v1/user`, { headers: { apikey: c.anon || c.service, Authorization: 'Bearer ' + token } });
      if (!r.ok) return json({ ok: false, error: 'A sessão terminou. Entra outra vez.' }, 401);
      sessao = await r.json();
    }
    const email = String(sessao?.email || b.email || '').trim().toLowerCase();
    const nome = texto(b.nome, 80);
    if (!nome || !EMAIL_RE.test(email) || email.length > 160) return json({ ok: false, error: MENSAGENS.dados }, 400);
    if (!sessao) {
      if (!env.RESEND_API_KEY) return json({ ok: false, error: 'O envio de e-mail ainda não está ligado.' }, 503);
      const m = await rateLimit(env, await clientKey(new Request('https://x', { headers: { 'cf-connecting-ip': email } }), 'clubi-mail'), 3, 3600);
      if (!m.ok) return json({ ok: true, email_enviado: true });
    }
    const dados = { nome, forma: texto(b.forma, 12), codigo: texto(b.codigo, 40), canal: texto(b.canal, 200), pais: texto(b.pais, 60),
      tipo: texto(b.tipo, 10), redes: texto(b.redes, 300) };
    const r = await rest(env, 'rpc/clubi_pedir', { method: 'POST', body: { p_email: email, p_dados: dados } });
    if (!r.ok) throw new Error('clubi_pedir_' + r.status);
    // "Já é membro" não se revela a quem não provou ser o dono do e-mail: segue a ligação de entrada.
    const jaMembro = r.data?.erro === 'ja_membro';
    if (!r.data?.ok && !jaMembro) return json({ ok: false, error: MENSAGENS[r.data?.erro] || 'Não foi possível.' }, 409);
    if (r.data?.espera) return json({ ok: true, espera: true });
    if (sessao) return json({ ok: true, concluir: true });

    const existe = await findUserId(env, email);
    await enviarLigacao(env, email, nome, 'Confirma a tua entrada no CLUBI',
      'Recebemos o teu pedido de entrada no CLUBI. Abre a ligação para confirmar que este e-mail é teu. A ligação só funciona uma vez. Se não pediste, ignora este e-mail.',
      'Confirmar entrada', existe ? 'magiclink' : 'invite');
    return json({ ok: true, email_enviado: true });
  } catch (e) {
    console.error('clubi-entrar:', String(e?.message || '').slice(0, 200));
    return json({ ok: false, error: 'Não foi possível concluir. Tenta outra vez daqui a pouco.' }, 500);
  }
}
