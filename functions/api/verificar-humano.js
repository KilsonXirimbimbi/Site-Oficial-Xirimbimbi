// Confirma, no servidor, o token do Cloudflare Turnstile. Usado só ao activar a palavra-passe.
export async function onRequestPost({ request, env }) {
  if (!env.TURNSTILE_SECRET) return Response.json({ ok: false, erro: 'Falta TURNSTILE_SECRET no Cloudflare' }, { status: 500 });
  const { token } = await request.json().catch(() => ({}));
  if (!token) return Response.json({ ok: false }, { status: 400 });
  const corpo = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: request.headers.get('CF-Connecting-IP') || '' });
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: corpo });
  const j = await r.json().catch(() => ({}));
  return Response.json({ ok: !!j.success });
}
