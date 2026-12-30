// Página de partilha: mostra a prévia e leva quem entra à página comercial da Jornada.
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export async function onRequestGet({ params, env, request }) {
  const site = new URL(request.url).origin, destino = site + '/jornada-do-criador/';
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return Response.redirect(destino, 302);
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/partilhas?id=eq.${params.id}&select=tipo,titulo,texto`, { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY } });
  const p = r.ok ? (await r.json())[0] : null;
  if (!p) return Response.redirect(destino, 302);
  // Cada área na sua: o que vem do CLUBI leva ao CLUBI.
  const clubi = String(p.tipo).startsWith('CLUBI'), alvo = clubi ? site + '/clubi/' : destino;
  const t = esc(`${p.tipo}: ${p.titulo}`), d = esc(p.texto || (clubi ? 'Partilhado a partir do CLUBI.' : 'Partilhado a partir da Jornada do Criador.'));
  return new Response(`<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>${t}</title><meta name="robots" content="noindex"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:image" content="${site}/assets/images/jornada-cartao.jpg"><meta name="twitter:card" content="summary_large_image"></head><body style="background:#2a1800;color:#fff;font-family:Arial,sans-serif;text-align:center;padding:40px"><p><a style="color:#e7bd48" href="${alvo}">${clubi ? 'Conhecer o CLUBI' : 'Conhecer a Jornada do Criador'}</a></p><script>location.replace(${JSON.stringify(alvo)})</script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
