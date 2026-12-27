// Cria na Hotmart o cupão pessoal do membro (válido 48 horas).
export async function onRequestPost({ request, env }) {
  const auth = request.headers.get('Authorization') || '';
  const erro = (m, s = 400) => Response.json({ erro: m }, { status: s });
  const k = env.SUPABASE_SERVICE_ROLE_KEY, h = { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' };
  const u = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: k, Authorization: auth } });
  if (!u.ok) return erro('Sessão inválida', 401);
  const { id } = await u.json();
  const activo = await (await fetch(`${env.SUPABASE_URL}/rest/v1/cupoes_pessoais?user_id=eq.${id}&usado=is.false&expira=gt.${new Date().toISOString()}&select=codigo,percentagem,expira&limit=1`, { headers: h })).json();
  if (activo[0]) return Response.json(activo[0]);
  const d = await (await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/meu_desconto`, { method: 'POST', headers: { apikey: k, Authorization: auth, 'Content-Type': 'application/json' }, body: '{}' })).json();
  const pct = Math.min(50, (d?.compras || 0) * 10);
  if (!pct) return erro('Ainda não tens desconto.');
  const ids = String(env.HOTMART_PRODUCT_ID || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!ids.length || !ids.every(x => /^\d+$/.test(x))) return erro('HOTMART_PRODUCT_ID no Cloudflare tem de ser o número do produto (não o código do link de pagamento).', 501);
  const t = await fetch(`https://api-sec-vlc.hotmart.com/security/oauth/token?grant_type=client_credentials&client_id=${env.HOTMART_CLIENT_ID}&client_secret=${env.HOTMART_CLIENT_SECRET}`, { method: 'POST', headers: { Authorization: /^Basic /i.test(env.HOTMART_BASIC || '') ? env.HOTMART_BASIC : `Basic ${env.HOTMART_BASIC}` } });
  if (!t.ok) return erro(`A Hotmart não aceitou as credenciais (código ${t.status}).`, 502);
  const { access_token } = await t.json();
  const codigo = `XIRI${pct}${crypto.randomUUID().slice(0, 8).toUpperCase()}`, fim = Date.now() + 48 * 3600e3;
  // HOTMART_PRODUCT_ID aceita vários IDs separados por vírgulas (um por produto onde o desconto vale).
  for (const produto of String(env.HOTMART_PRODUCT_ID || '').split(',').map(x => x.trim()).filter(Boolean)) {
    const c = await fetch(`https://developers.hotmart.com/products/api/v1/product/${produto}/coupon`, { method: 'POST', headers: { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ code: codigo, discount: pct / 100, end_date: fim }) });
    if (!c.ok) { const m = (await c.text()).slice(0, 200); console.log('hotmart cupao', produto, c.status, m); return erro(`A Hotmart recusou o cupão (código ${c.status}): ${m}`, 502); }
  }
  if (!env.HOTMART_PRODUCT_ID) return erro('Falta HOTMART_PRODUCT_ID no Cloudflare.', 501);
  const novo = { codigo, percentagem: pct, expira: new Date(fim).toISOString() };
  const g = await fetch(`${env.SUPABASE_URL}/rest/v1/cupoes_pessoais`, { method: 'POST', headers: h, body: JSON.stringify({ ...novo, user_id: id }) });
  if (!g.ok) return erro('Não foi possível guardar o cupão.', 500);
  const z = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/gastar`, { method: 'POST', headers: h, body: JSON.stringify({ p_user: id, p_n: 100000 }) });
  return z.ok ? Response.json(novo) : erro('Cupão criado, mas o saldo não foi reiniciado. Contacta o apoio.', 500);
}
