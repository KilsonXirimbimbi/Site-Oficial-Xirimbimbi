import { json, exigirAdmin, tokenGoogle } from './_comum.js';

const BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const gcal = async (env, caminho, opcoes = {}) => {
  const r = await fetch(BASE + caminho, { ...opcoes, headers: { Authorization: 'Bearer ' + await tokenGoogle(env), 'Content-Type': 'application/json' } });
  const j = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Google Agenda: ' + (j.error?.message || r.status));
  return j;
};

export async function onRequestPost({ request, env }) {
  const a = await exigirAdmin(request, env); if (a.erro) return a.erro;
  const b = await request.json().catch(() => ({}));
  const id = /^[a-z0-9_]{5,1024}$/i.test(b.id || '') ? b.id : null;
  try {
    // Próximos compromissos, lidos directamente do Google (o que mudares lá aparece aqui).
    if (b.accao === 'listar') {
      const data = v => !isNaN(Date.parse(v)) && new Date(v).toISOString();
      const j = await gcal(env, '?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=' + encodeURIComponent(data(b.de) || new Date().toISOString()) + (data(b.ate) ? '&timeMax=' + encodeURIComponent(data(b.ate)) : ''));
      return json({ ok: true, eventos: (j.items || []).map(e => ({ id: e.id, titulo: e.summary || '(sem título)', inicio: e.start?.dateTime || e.start?.date, fim: e.end?.dateTime || e.end?.date, convidados: (e.attendees || []).map(x => ({ email: x.email, resposta: x.responseStatus })) })) });
    }
    if (b.accao === 'cancelar') {
      if (!id) return json({ erro: 'Evento inválido.' }, 400);
      await gcal(env, `/${id}?sendUpdates=all`, { method: 'DELETE' });
      return json({ ok: true });
    }
    const inicio = new Date(b.inicio), min = Number(b.minutos) || 30;
    if (!b.titulo && !id || isNaN(inicio) || min < 5 || min > 1440) return json({ erro: 'Indica título, data e duração.' }, 400);
    const fim = new Date(+inicio + min * 60000);
    if (!b.forcar) {
      const j = await gcal(env, `?singleEvents=true&timeMin=${encodeURIComponent(inicio.toISOString())}&timeMax=${encodeURIComponent(fim.toISOString())}`);
      const choque = (j.items || []).find(e => e.id !== id && e.transparency !== 'transparent' && e.status !== 'cancelled');
      if (choque) return json({ erro: 'Já tens «' + (choque.summary || 'sem título') + '» marcado ' + (choque.start?.dateTime ? 'em ' + new Date(choque.start.dateTime).toLocaleString('pt-PT', { timeZone: 'Africa/Luanda', dateStyle: 'short', timeStyle: 'short' }) + ' (hora de Luanda)' : 'nesse dia inteiro'), conflito: true }, 409);
    }
    const quando = { start: { dateTime: inicio.toISOString() }, end: { dateTime: fim.toISOString() } };
    if (id) { await gcal(env, `/${id}?sendUpdates=all`, { method: 'PATCH', body: JSON.stringify({ ...quando, ...(b.titulo ? { summary: String(b.titulo).slice(0, 200) } : {}) }) }); return json({ ok: true, id }); }
    const convidado = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email || '') ? b.email : null;
    const j = await gcal(env, '?sendUpdates=' + (convidado ? 'all' : 'none'), { method: 'POST', body: JSON.stringify({ summary: String(b.titulo).slice(0, 200), description: String(b.descricao || '').slice(0, 2000), ...quando, attendees: convidado ? [{ email: convidado }] : undefined }) });
    return json({ ok: true, id: j.id, ligacao: j.htmlLink });
  } catch (e) { return json({ erro: String(e.message) }, 500); }
}
