// Taxas do dia (uma vez por dia na origem). Fonte: exchangerate-api.com.
export async function onRequestGet() {
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD', { cf: { cacheTtl: 21600, cacheEverything: true } });
    const d = await r.json(); if (d.result !== 'success') throw new Error('cambio');
    return Response.json({ taxas: d.rates }, { headers: { 'Cache-Control': 'public, max-age=21600' } });
  } catch { return Response.json({ erro: true }, { status: 502 }); }
}
