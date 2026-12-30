// Pré-visualização automática dos vídeos do TikTok e do Instagram. O membro não precisa de carregar capa.
// O oEmbed da Meta deixou de dar miniaturas (Novembro de 2025): lê-se a imagem que a própria publicação anuncia.
// Sem imagem (404), o site mostra o leitor oficial da rede, que traz a sua pré-visualização.
const nada = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'public, max-age=600' } });
const limpa = t => t.replace(/\\u0026/g, '&').replace(/&amp;/g, '&').replace(/\\\//g, '/');
const daMeta = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)(cdninstagram\.com|fbcdn\.net)$/.test(x.hostname); } catch { return false; } };

async function instagram(tipo, id) {
  const base = `https://www.instagram.com/${tipo}/${id}/`;
  for (const [pagina, agente] of [[base, 'facebookexternalhit/1.1'], [base + 'embed/captioned/', 'Mozilla/5.0']]) {
    const r = await fetch(pagina, { headers: { 'User-Agent': agente, Accept: 'text/html' } }).catch(() => null);
    if (!r || !r.ok) continue;
    const html = await r.text();
    const m = /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i.exec(html) || /class="EmbeddedMediaImage"[^>]*?\ssrc="([^"]+)"/i.exec(html);
    const img = m && limpa(m[1]);
    if (!img || !daMeta(img)) continue;
    // A imagem passa pelo site: o Instagram não deixa o navegador mostrá-la directamente.
    const f = await fetch(img).catch(() => null);
    if (f && f.ok && /^image\//.test(f.headers.get('content-type') || '')) return new Response(f.body, { headers: { 'Content-Type': f.headers.get('content-type'), 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
  }
  return nada();
}

export async function onRequestGet({ request, waitUntil }) {
  const u = new URL(request.url).searchParams.get('u') || '';
  const ig = /^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(reel|p)\/([\w-]+)/.exec(u);
  if (ig) {
    const cache = globalThis.caches?.default, guardada = cache && await cache.match(request);
    if (guardada) return guardada;
    const r = await instagram(ig[1], ig[2]);
    if (cache && r.ok) waitUntil(cache.put(request, r.clone()));
    return r;
  }
  if (!/^https:\/\/([a-z]+\.)?tiktok\.com\//.test(u)) return nada();
  const r = await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(u)).catch(() => null);
  const t = r && r.ok ? (await r.json().catch(() => ({}))).thumbnail_url : null;
  return t ? Response.redirect(t, 302) : nada();
}
