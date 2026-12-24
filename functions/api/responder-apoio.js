// Guarda a resposta a uma reclamação e envia-a por e-mail (só administradores).
export async function onRequestPost({ request, env }) {
  const h = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json' };
  const erro = (m, s) => Response.json({ erro: m }, { status: s });
  const u = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: h.apikey, Authorization: request.headers.get('Authorization') || '' } });
  if (!u.ok) return erro('Sessão inválida', 401);
  const { id: uid } = await u.json();
  const adm = await (await fetch(`${env.SUPABASE_URL}/rest/v1/admins?user_id=eq.${uid}&select=user_id`, { headers: h })).json();
  if (!adm.length) return erro('Sem permissão', 403);
  const { id, resposta } = await request.json();
  if (!id || !resposta?.trim()) return erro('Falta a resposta', 400);
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/journey_support_requests?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { ...h, Prefer: 'return=representation' }, body: JSON.stringify({ resposta, status: 'resolvido', respondido_em: new Date().toISOString() }) });
  const [p] = r.ok ? await r.json() : [];
  if (!p) return erro('Não foi possível guardar', 500);
  const m = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: env.EMAIL_FROM, to: p.email, subject: `Resposta: ${p.subject}`, text: `Olá, meu cria.\n\n${resposta}\n\nCom toda a satisfação,\nXirimbimbi` }) });
  return Response.json({ email: m.ok });
}
