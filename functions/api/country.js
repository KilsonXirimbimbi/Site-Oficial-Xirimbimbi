// Devolve o país do visitante, detectado pela rede do Cloudflare (gratuito, sem cookies).
export async function onRequestGet({ request }) {
  const country = (request.cf && request.cf.country) || '';
  return new Response(JSON.stringify({ country }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}
