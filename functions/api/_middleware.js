import { sameOrigin } from '../_lib/security.js';
export async function onRequest({ request, env, next }) {
  const r = await next(), o = request.headers.get('origin');
  if (!o || !new URL(request.url).pathname.endsWith('/api/form') || !sameOrigin(request, env)) return r;
  const n = new Response(r.body, r); n.headers.set('Access-Control-Allow-Origin', o); return n;
}
