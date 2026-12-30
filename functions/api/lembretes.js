import { json, db } from './canais/_comum.js';
import { enviarPush } from './push/_push.js';
// Chamado de minuto a minuto pelo Supabase (database/fase-28-lembretes.sql). Envia cada lembrete uma só vez.
// Não recebe dados de quem chama: só trata o que já está na agenda e chegou à hora.
export async function enviarLembretes(env, agora = Date.now()) {
  const r = await db(env, '/rest/v1/agendamentos?select=id,assunto,nome,inicio,lembrete_min&lembrete_min=not.is.null&lembrete_enviado=is.null&estado=neq.cancelado'
    + '&inicio=gt.' + new Date(agora).toISOString() + '&inicio=lte.' + new Date(agora + 8 * 864e5).toISOString() + '&order=inicio&limit=500');
  if (!r.ok) throw new Error('Corre database/fase-28-lembretes.sql no Supabase.');
  let enviados = 0;
  for (const a of r.j || []) {
    if (Date.parse(a.inicio) - a.lembrete_min * 6e4 > agora) continue;
    const este = '/rest/v1/agendamentos?id=eq.' + encodeURIComponent(a.id);
    // Primeiro reserva, para duas chamadas ao mesmo tempo não enviarem duas vezes.
    const meu = await db(env, este + '&lembrete_enviado=is.null', { method: 'PATCH', prefer: 'return=representation', body: { lembrete_enviado: new Date(agora).toISOString() } });
    if (!meu.ok || !meu.j?.length) continue;
    const quando = new Date(a.inicio).toLocaleString('pt-PT', { timeZone: 'Africa/Luanda', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const n = await enviarPush(env, { titulo: 'Lembrete', corpo: [a.assunto, a.nome, quando].filter(Boolean).join(' · '), url: '/admin/?ver=agendamentos&id=' + encodeURIComponent(a.id) }).catch(() => 0);
    // Nenhum aparelho recebeu: liberta, para tentar no minuto seguinte.
    if (n) enviados++; else await db(env, este, { method: 'PATCH', body: { lembrete_enviado: null } });
  }
  return enviados;
}
export async function onRequestPost({ env }) {
  try { await enviarLembretes(env); } catch (e) { console.log('lembretes:', e.message); }
  return json({ ok: true });
}
