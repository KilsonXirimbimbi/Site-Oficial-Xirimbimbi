// Guarda a resposta a uma reclamação e envia-a por e-mail (só administradores).
import { erro, cab, admin, email, registar, assinar } from '../_lib/envio.js';

export async function onRequestPost({ request, env }) {
  if (!await admin(request, env)) return erro('Sessão inválida ou sem permissão', 403);
  const { id, resposta } = await request.json().catch(() => ({}));
  if (!id || !resposta?.trim()) return erro('Falta a resposta');
  const url = `${env.SUPABASE_URL}/rest/v1/journey_support_requests?id=eq.${encodeURIComponent(id)}`;
  const [p] = await (await fetch(url + '&select=email,subject', { headers: cab(env) })).json().catch(() => []);
  if (!p) return erro('Pedido não encontrado', 404);
  const e = await email(env, p.email, `Resposta: ${p.subject}`, assinar(resposta.trim()));
  // Só fica "resolvido" se o e-mail saiu. A resposta fica sempre visível na conta do membro.
  const r = await fetch(url, { method: 'PATCH', headers: cab(env), body: JSON.stringify({ resposta: resposta.trim(), status: e.ok ? 'resolvido' : 'em_analise', respondido_em: new Date().toISOString() }) });
  if (!r.ok) return erro('Não foi possível guardar: ' + (await r.text()).slice(0, 200), 500);
  if (e.ok) await registar(env, { canal: 'email', destino: p.email, assunto: p.subject, texto: resposta.trim() });
  return Response.json({ email: e.ok, motivo: e.motivo });
}
