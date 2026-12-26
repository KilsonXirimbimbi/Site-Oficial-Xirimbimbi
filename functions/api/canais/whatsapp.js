// Webhook da Meta: estados de entrega, respostas recebidas e pedidos para não receber.
import { json, config, db } from './_comum.js';

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url), v = config(env).waVerify;
  if (v && u.searchParams.get('hub.mode') === 'subscribe' && u.searchParams.get('hub.verify_token') === v) return new Response(u.searchParams.get('hub.challenge'));
  return new Response('Recusado', { status: 403 });
}

async function assinaturaValida(segredo, corpo, cabecalho) {
  if (!segredo || !/^sha256=[0-9a-f]{64}$/.test(cabecalho || '')) return false;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  return crypto.subtle.verify('HMAC', k, Uint8Array.from(cabecalho.slice(7).match(/../g), h => parseInt(h, 16)), corpo);
}

export async function onRequestPost({ request, env }) {
  const corpo = await request.arrayBuffer();
  if (!await assinaturaValida(config(env).waSecret, corpo, request.headers.get('X-Hub-Signature-256'))) return new Response('Assinatura inválida', { status: 401 });
  const dados = JSON.parse(new TextDecoder().decode(corpo));
  let falhou = false;
  const gravar = async (...args) => { const r = await db(env, ...args); if (!r.ok && r.status !== 409) falhou = true; return r; };
  for (const e of dados.entry || []) for (const c of e.changes || []) {
    for (const s of c.value?.statuses || []) {
      const filtro = '/rest/v1/comunicacoes?externo_id=eq.' + encodeURIComponent(s.id);
      // O estado só avança: "enviado" nunca apaga "entregue".
      if (s.status === 'delivered') await gravar(filtro + '&estado=in.(em_processamento,enviado)', { method: 'PATCH', body: { estado: 'entregue' } });
      if (s.status === 'read') await gravar(filtro, { method: 'PATCH', body: { estado: 'entregue', lido_em: new Date().toISOString() } });
      if (s.status === 'failed') await gravar(filtro, { method: 'PATCH', body: { estado: 'falhou', erro: String(s.errors?.[0]?.title || 'Falhou na Meta').slice(0, 500) } });
    }
    for (const m of c.value?.messages || []) {
      const texto = m.text?.body || '[' + m.type + ']';
      // Quem escreve pela primeira vez entra logo nos contactos, sem duplicar.
      const fone = String(m.from).replace(/\D/g, ''), curto = fone.startsWith('244') ? fone.slice(3) : fone;
      const existe = await db(env, `/rest/v1/contacts?select=id&phone_norm=in.(${fone},${curto})&limit=1`);
      if (existe.ok && !existe.j.length) {
        const novo = { name: c.value.contacts?.[0]?.profile?.name || '+' + fone, phone: '+' + fone, phone_norm: fone, status: 'novo_lead' };
        const r = await db(env, '/rest/v1/contacts', { method: 'POST', body: { ...novo, origin: 'whatsapp' } });
        if (!r.ok && r.status !== 409) await gravar('/rest/v1/contacts', { method: 'POST', body: { ...novo, origin: 'manual' } });
      }
      await gravar('/rest/v1/comunicacoes', { method: 'POST', body: { direcao: 'entrada', canal: 'whatsapp', destino: m.from, texto: texto.slice(0, 4000), estado: 'recebido', externo_id: m.id } });
      if (/^\s*(parar|sair|stop|cancelar)\s*[.!]*\s*$/i.test(texto)) await gravar('/rest/v1/comunicacao_bloqueios', { method: 'POST', body: { canal: 'whatsapp', destino: m.from, motivo: 'pedido por mensagem' } });
    }
  }
  // Se a base falhar, a Meta volta a tentar.
  return falhou ? json({ erro: 'Não gravado' }, 500) : json({ ok: true });
}
