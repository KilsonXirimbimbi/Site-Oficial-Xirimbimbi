// Página pública do distintivo: nome, fotografia e fase de quem partilhou. Sem SQL.
export async function onRequestGet({ request, env }) {
  const nada = (s = 404) => Response.json({ erro: true }, { status: s });
  const pin = (new URL(request.url).searchParams.get('c') || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,8}$/.test(pin)) return nada();
  const base = env.SUPABASE_URL, chave = env.SUPABASE_SERVICE_ROLE_KEY, h = { apikey: chave, Authorization: `Bearer ${chave}` };
  const ler = async c => { const r = await fetch(base + c, { headers: h }); if (!r.ok) throw new Error(c); return r.json(); };
  try {
    const [dono] = await ler(`/rest/v1/codigos_partilha?pin=eq.${pin}&select=user_id`);
    if (!dono) return nada();
    const id = dono.user_id;
    const [u, ind, perfis] = await Promise.all([ler(`/auth/v1/admin/users/${id}`), ler(`/rest/v1/indicacoes?referrer=eq.${id}&valida=is.true&select=email,usada`), ler(`/rest/v1/profiles?id=eq.${id}&select=display_name`).catch(() => [])]);
    const nome = (perfis[0]?.display_name || u.user_metadata?.full_name || u.user_metadata?.display_name || '').trim().split(/\s+/).slice(0, 2).join(' ') || 'Membro da Jornada';
    const fase = Math.min(5, new Set(ind.map(x => String(x.email).toLowerCase())).size);
    const desconto = Math.min(5, new Set(ind.filter(x => !x.usada).map(x => String(x.email).toLowerCase())).size) * 10;
    const mestre = (await ler(`/rest/v1/crias?user_id=eq.${id}&select=user_id`)).length > 0;
    let foto = null;
    const f = await fetch(`${base}/storage/v1/object/avatars/${id}/foto.jpg`, { headers: h });
    if (f.ok) { const b = new Uint8Array(await f.arrayBuffer()); if (b.length < 3e6) { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); foto = 'data:image/jpeg;base64,' + btoa(s); } }
    return Response.json({ nome, fase, foto, mestre, desconto }, { headers: { 'Cache-Control': 'private, max-age=300' } });
  } catch { return nada(502); }
}
