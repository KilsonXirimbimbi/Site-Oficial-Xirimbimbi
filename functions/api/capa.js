// Capa de um vídeo do TikTok. Sem capa, o cartão mostra a imagem de reserva.
export async function onRequestGet({ request }) {
  const u = new URL(request.url).searchParams.get('u') || '';
  if (!/^https:\/\/([a-z]+\.)?tiktok\.com\//.test(u)) return new Response(null, { status: 404 });
  const r = await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(u)).catch(() => null);
  const t = r && r.ok ? (await r.json().catch(() => ({}))).thumbnail_url : null;
  return t ? Response.redirect(t, 302) : new Response(null, { status: 404 });
}
