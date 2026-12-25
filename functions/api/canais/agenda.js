import { json, exigirAdmin, tokenGoogle } from './_comum.js';

export async function onRequestPost({ request, env }) {
  const a = await exigirAdmin(request, env); if (a.erro) return a.erro;
  const b = await request.json().catch(() => ({}));
  const inicio = new Date(b.inicio), min = Number(b.minutos) || 30;
  if (!b.titulo || isNaN(inicio) || min < 5 || min > 1440) return json({ erro: 'Indica título, data e duração.' }, 400);
  const convidado = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email || '') ? b.email : null;
  try {
    const r = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=' + (convidado ? 'all' : 'none'), { method: 'POST', headers: { Authorization: 'Bearer ' + await tokenGoogle(env), 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary: String(b.titulo).slice(0, 200), description: String(b.descricao || '').slice(0, 2000), start: { dateTime: inicio.toISOString() }, end: { dateTime: new Date(+inicio + min * 60000).toISOString() }, attendees: convidado ? [{ email: convidado }] : undefined }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return json({ erro: 'Google Agenda: ' + (j.error?.message || r.status) }, 502);
    return json({ ok: true, ligacao: j.htmlLink });
  } catch (e) { return json({ erro: String(e.message) }, 500); }
}
