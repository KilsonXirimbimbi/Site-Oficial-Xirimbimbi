// Webhook da WhatsApp Cloud API: cria ou actualiza o contacto no CRM.
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  return q.get('hub.verify_token') === env.WHATSAPP_VERIFY_TOKEN ? new Response(q.get('hub.challenge')) : new Response('não', { status: 403 });
}
export async function onRequestPost({ request, env }) {
  const corpo = await request.text(), enc = new TextEncoder();
  const chave = await crypto.subtle.importKey('raw', enc.encode(env.WHATSAPP_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const ass = 'sha256=' + [...new Uint8Array(await crypto.subtle.sign('HMAC', chave, enc.encode(corpo)))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (ass !== request.headers.get('x-hub-signature-256')) return new Response('assinatura inválida', { status: 401 });
  const k = env.SUPABASE_SERVICE_ROLE_KEY, h = { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' };
  const url = `${env.SUPABASE_URL}/rest/v1/contacts`;
  for (const v of (JSON.parse(corpo).entry || []).flatMap(e => e.changes || []).map(c => c.value)) {
    for (const m of v.messages || []) {
      const fone = String(m.from).replace(/\D/g, ''), texto = m.text?.body || `[${m.type}]`;
      const areas = [/livro|judas/i.test(texto) && 'livro', /jornada|s[eé]rie/i.test(texto) && 'jornada'].filter(Boolean);
      const [c] = await (await fetch(`${url}?phone_norm=eq.${fone}&select=id,tags&limit=1`, { headers: h })).json();
      const dados = { tags: [...new Set([...(c?.tags || []), ...areas])], comportamento: `WhatsApp: ${texto.slice(0, 300)}`, updated_at: new Date().toISOString() };
      const novo = { ...dados, name: v.contacts?.[0]?.profile?.name || null, phone: '+' + fone, phone_norm: fone, status: 'novo_lead' };
      let r = c ? await fetch(`${url}?id=eq.${c.id}`, { method: 'PATCH', headers: h, body: JSON.stringify(dados) })
        : await fetch(url, { method: 'POST', headers: h, body: JSON.stringify({ ...novo, origin: 'whatsapp' }) });
      if (!r.ok && !c) r = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify({ ...novo, origin: 'manual' }) });
      if (!r.ok) return new Response('erro', { status: 500 });
      // Guarda a mensagem recebida no histórico do contacto, para aparecer no painel.
      const [ct] = await (await fetch(`${url}?phone_norm=eq.${fone}&select=id&limit=1`, { headers: h })).json().catch(() => []);
      if (ct) await fetch(`${env.SUPABASE_URL}/rest/v1/interactions`, { method: 'POST', headers: h, body: JSON.stringify({ contact_id: ct.id, channel: 'whatsapp', direction: 'entrada', body: texto.slice(0, 4000) }) }).catch(() => {});
    }
  }
  return new Response('ok');
}
