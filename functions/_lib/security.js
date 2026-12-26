// Protecções comuns: verificação de origem (CSRF) e limite de pedidos (rate limiting).
import { rest } from './supabase.js';

// Pedidos feitos por navegadores de outros sites são recusados. Pedidos sem Origin
// (ferramentas de linha de comandos, webhooks) não são afectados: o CSRF só existe em navegadores.
export function sameOrigin(request, env) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const o = new URL(origin).host;
    const hosts = new Set([new URL(request.url).host]);
    if (env && env.SITE_URL) hosts.add(new URL(env.SITE_URL).host);
    for (const u of String(env?.LEADS_ORIGINS || '').split(',')) if (u.trim()) hosts.add(new URL(u.trim()).host);
    return hosts.has(o);
  } catch { return false; }
}

export async function clientKey(request, scope) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'sem-ip';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(ip)));
  return scope + ':' + [...new Uint8Array(d)].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Devolve { ok:false } quando o limite foi excedido. Se a função SQL ainda não existir
// (migração por executar), NÃO bloqueia ninguém: devolve { ok:true, skipped:true } e o
// Diagnóstico do painel avisa. Uma falha do limitador nunca derruba o formulário.
export async function rateLimit(env, key, limit, windowSeconds) {
  try {
    const r = await rest(env, 'rpc/rate_limit_hit', { method: 'POST', body: { p_key: key, p_limit: limit, p_window_seconds: windowSeconds } });
    if (!r.ok) return { ok: true, skipped: true };
    return { ok: r.data === true };
  } catch { return { ok: true, skipped: true }; }
}
