// Aviso de um encontro aos membros: notificação interna e e-mail. Só o administrador.
// Cada pessoa recebe uma vez (chave única na base). Envia em lotes: o painel repete até "restantes" = 0.
import { json, rest, cfg } from '../../_lib/supabase.js';
import { sameOrigin } from '../../_lib/security.js';
import { emailHtml } from '../../_lib/marca.js';
import { enviarPush } from '../push/_push.js';

const LOTE = 15; // cada envio gasta 2 pedidos; o plano gratuito do Cloudflare limita os pedidos por chamada.
const LOTE_PUSH = 8; // o push gasta 4 ou mais; vai em chamadas próprias, depois dos e-mails.
const GRUPOS = ['todos', 'angola', 'leitor', 'escritor', 'youtube'];

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request, env)) return json({ ok: false, error: 'origem' }, 403);
  try {
    const c = cfg(env), token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const u = token && await fetch(`${c.url}/auth/v1/user`, { headers: { apikey: c.anon || c.service, Authorization: 'Bearer ' + token } });
    if (!u || !u.ok) return json({ ok: false, error: 'sessao' }, 401);
    const uid = (await u.json()).id;
    const adm = await rest(env, 'admins', { query: `?select=user_id&user_id=eq.${encodeURIComponent(uid)}` });
    if (!adm.ok || !adm.data?.length) return json({ ok: false, error: 'sem_permissao' }, 403);

    const b = await request.json();
    const tipo = ['post', 'episodio'].includes(b.tipo) ? b.tipo : 'evento';
    const id = String(b.evento_id || ''); let grupo = GRUPOS.includes(b.grupo) ? b.grupo : null;
    if (!/^[0-9a-f-]{36}$/i.test(id) || !grupo) return json({ ok: false, error: 'dados' }, 400);
    const tabela = { post: 'clubi_posts', episodio: 'clubi_episodios', evento: 'clubi_eventos' }[tipo];
    const ev = (await rest(env, tabela, { query: `?select=*&id=eq.${id}` })).data?.[0];
    const publicado = ev && (tipo === 'post' ? ev.estado === 'publicado' && new Date(ev.publicar_em) <= new Date() : tipo === 'episodio' ? ev.publicado : ev.estado === 'publicado');
    if (!publicado) return json({ ok: false, error: 'Publica antes de avisar.' }, 409);
    if (tipo === 'episodio' && ev.acesso === 'youtube') grupo = 'youtube';
    const rota = { post: 'newsletter/' + id, episodio: 'podcast', evento: 'calendario' }[tipo];
    const dest = await rest(env, 'rpc/clubi_destinatarios', { method: 'POST', body: { p_grupo: grupo } });
    if (!dest.ok) throw new Error('destinatarios_' + dest.status);
    const lista = dest.data || [];

    const quando = tipo === 'evento' ? new Date(ev.inicio).toLocaleString('pt-PT', { dateStyle: 'long', timeStyle: 'short', timeZone: ev.fuso || 'Africa/Luanda' }) + ' (' + (ev.fuso || 'Africa/Luanda') + ')' : (tipo === 'post' ? 'Nova carta' : 'Novo episódio') + ' de Palavrões By Xirimbimbi';
    if (lista.length) {
      const n = await rest(env, 'clubi_notificacoes', { method: 'POST', query: '?on_conflict=user_id,chave', prefer: 'resolution=ignore-duplicates,return=minimal',
        body: lista.map(p => ({ user_id: p.user_id, titulo: ev.titulo, texto: quando, url: '/clubi/membros/' + rota, chave: tipo + ':' + ev.id })) });
      if (!n.ok) throw new Error('notificacoes_' + n.status);
    }
    const feitos = await rest(env, 'clubi_envios', { query: `?select=user_id&evento_id=eq.${id}&canal=eq.email&limit=10000` });
    const ja = new Set((feitos.data || []).map(x => x.user_id));
    const faltam = lista.filter(p => !ja.has(p.user_id));
    // Push: só quem ligou os avisos num aparelho, uma vez por pessoa.
    const subs = (await rest(env, 'push_subs', { query: '?select=user_id&user_id=not.is.null&limit=10000' })).data || [];
    const comAparelho = new Set(subs.map(x => x.user_id));
    const comPush = await rest(env, 'clubi_envios', { query: `?select=user_id&evento_id=eq.${id}&canal=eq.push&limit=10000` });
    const jaPush = new Set((comPush.data || []).map(x => x.user_id));
    const porPush = lista.filter(p => comAparelho.has(p.user_id) && !jaPush.has(p.user_id));
    const porEmail = env.RESEND_API_KEY ? faltam : [];
    if (!porEmail.length) {
      let push = 0;
      for (const p of porPush.slice(0, LOTE_PUSH)) {
        const r = await rest(env, 'clubi_envios', { method: 'POST', body: { evento_id: id, user_id: p.user_id, canal: 'push' }, prefer: 'return=minimal' });
        if (!r.ok) continue;
        try { if (await enviarPush(env, { titulo: 'CLUBI: ' + String(ev.titulo).slice(0, 70), corpo: String(quando).slice(0, 150), url: '/clubi/membros/' + rota }, p.user_id)) push++; }
        catch (e) { console.log('clubi-push:', e.message); }
      }
      return json({ ok: true, avisos: lista.length, enviados: 0, push, restantes: Math.max(0, porPush.length - LOTE_PUSH), sem_email: !env.RESEND_API_KEY });
    }

    const from = String(env.RESEND_FROM_EMAIL || 'no-reply@xirimbimbi.com');
    const url = (env.SITE_URL || 'https://xirimbimbi.com').replace(/\/+$/, '') + '/clubi/membros/' + rota;
    let enviados = 0, falhas = 0;
    for (const p of faltam.slice(0, LOTE)) {
      // Reserva primeiro: dois envios ao mesmo tempo não repetem a pessoa.
      const r = await rest(env, 'clubi_envios', { method: 'POST', body: { evento_id: id, user_id: p.user_id }, prefer: 'return=minimal' });
      if (!r.ok) continue;
      const corpo = `Olá, ${p.nome}.\n\n${ev.titulo}\n${quando}${ev.localizacao ? '\n' + ev.localizacao : ''}\n\n${tipo === 'post' ? '' : ev.descricao || ''}`;
      const e = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: from.includes('<') ? from : `Xirimbimbi <${from}>`, to: [p.email], subject: 'CLUBI: ' + ev.titulo, text: corpo + '\n\n' + url, html: emailHtml(corpo, { t: 'Ver no CLUBI', url }, 'CLUBI') }) });
      if (e.ok) enviados++;
      else { falhas++; await rest(env, 'clubi_envios', { method: 'DELETE', query: `?evento_id=eq.${id}&user_id=eq.${p.user_id}&canal=eq.email` }); }
    }
    return json({ ok: true, avisos: lista.length, enviados, falhas, restantes: falhas ? 0 : Math.max(0, faltam.length - LOTE) + porPush.length });
  } catch (e) {
    console.error('clubi-avisar:', String(e?.message || '').slice(0, 200));
    return json({ ok: false, error: 'Não foi possível enviar.' }, 500);
  }
}
