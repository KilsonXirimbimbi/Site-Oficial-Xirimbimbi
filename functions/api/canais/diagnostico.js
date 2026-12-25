// Diz o que está configurado. Nunca devolve o valor de um segredo.
import { json, config, db, exigirAdmin, tokenGoogle } from './_comum.js';

export async function onRequestGet({ request, env }) {
  const a = await exigirAdmin(request, env); if (a.erro) return a.erro;
  const c = config(env), linhas = [], p = (nome, ok, ajuda) => linhas.push({ nome, ok: !!ok, ajuda: ok ? '' : ajuda });
  p('WhatsApp: token', c.waToken, 'Secret WHATSAPP_ACCESS_TOKEN');
  p('WhatsApp: identificador do número', c.waPhone, 'Secret WHATSAPP_PHONE_NUMBER_ID');
  p('WhatsApp: versão da API', c.waVersao, 'Variável WHATSAPP_API_VERSION (a indicada no painel da Meta)');
  p('WhatsApp: webhook (verificação)', c.waVerify, 'Secret WHATSAPP_VERIFY_TOKEN');
  p('WhatsApp: webhook (assinatura)', c.waSecret, 'Secret WHATSAPP_APP_SECRET');
  if (c.waToken && c.waPhone && c.waVersao) {
    const r = await fetch(`https://graph.facebook.com/${c.waVersao}/${c.waPhone}?fields=display_phone_number`, { headers: { Authorization: 'Bearer ' + c.waToken } });
    const j = await r.json().catch(() => ({}));
    p('WhatsApp: ligação à Meta', r.ok, j.error?.message || 'A Meta recusou (' + r.status + ')');
  }
  p('Google: Client ID, Client Secret e Refresh Token', c.gId && c.gSecret && c.gRefresh, 'GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN');
  try { await tokenGoogle(env); p('Gmail e Agenda: autorização', true); } catch (e) { p('Gmail e Agenda: autorização', false, e.message); }
  const t = await db(env, '/rest/v1/comunicacoes?select=canal,estado,erro,criado&direcao=eq.saida&order=criado.desc&limit=10');
  p('Base de dados: histórico de envios', t.ok, 'Correr database/v51-canais.sql');
  return json({ linhas, ultimas: t.ok ? t.j : [] });
}
