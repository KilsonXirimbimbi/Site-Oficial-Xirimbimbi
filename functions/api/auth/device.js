// Regista o dispositivo de quem iniciou sessão e avisa por e-mail quando é novo.
import { json, cfg, rest, svcHeaders } from '../../_lib/supabase.js';
import { sameOrigin, rateLimit } from '../../_lib/security.js';
import { email as enviar } from '../../_lib/envio.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request, env)) return json({ ok: false }, 403);
  const c = cfg(env), token = request.headers.get('authorization') || '';
  const u = await fetch(`${c.url}/auth/v1/user`, { headers: { ...svcHeaders(c.service), Authorization: token } });
  if (!token || !u.ok) return json({ ok: false }, 401);
  const user = await u.json();
  if (!(await rateLimit(env, 'device:' + user.id, 20, 3600)).ok) return json({ ok: false }, 429);
  let body; try { body = await request.json(); } catch { return json({ ok: false }, 400); }
  // O cookie do servidor dura mais do que a memória do navegador (o Safari apaga-a ao fim de dias sem visitas).
  const guardado = /(?:^|; )xiri_ap=([0-9a-f-]{36})(?:;|$)/.exec(request.headers.get('cookie') || '')?.[1];
  const id = guardado || String(body.device || '');
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ ok: false }, 400);
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user.id + id)))].map(b => b.toString(16).padStart(2, '0')).join('');

  // "rede" guarda só o resumo do endereço IP. Sem o SQL fase-71, o aviso fica rigoroso.
  const ip = request.headers.get('cf-connecting-ip');
  const rede = ip ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user.id + ip)))].map(b => b.toString(16).padStart(2, '0')).join('') : null;
  const ler = campos => rest(env, 'security_devices', { query: `?user_id=eq.${user.id}&select=${campos}&limit=200` });
  let lista = await ler('device_hash,label,last_seen,rede');
  const temRede = lista.ok;
  if (!temRede) lista = await ler('device_hash');
  if (!lista.ok) return json({ ok: false, error: 'sql_em_falta' }, 503);
  const novo = !lista.data.some(d => d.device_hash === hash);
  const ua = request.headers.get('user-agent') || '';
  const sistema = /iPhone|iPad/.test(ua) ? 'iPhone ou iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : 'Outro sistema';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'navegador';
  const linha = { user_id: user.id, device_hash: hash, label: `${nav} em ${sistema}`, country: request.cf?.country || null, city: request.cf?.city || null, last_seen: new Date().toISOString() };
  const g = await rest(env, 'security_devices', { method: 'POST', query: '?on_conflict=user_id,device_hash', prefer: 'resolution=merge-duplicates,return=minimal', body: temRede ? { ...linha, rede } : linha });
  if (!g.ok) return json({ ok: false }, 500);

  // Mesmo navegador e sistema na mesma rede há menos de 30 dias: é o aparelho de sempre que perdeu a memória.
  const conhecido = temRede && rede && lista.data.some(d => d.rede === rede && d.label === linha.label && Date.now() - Date.parse(d.last_seen) < 2592e6);
  // No primeiro registo de cada conta não há aviso: não há com que comparar.
  if (novo && !conhecido && lista.data.length && user.email) {
    const onde = [linha.city, linha.country].filter(Boolean).join(', ') || 'local desconhecido';
    const quando = new Date().toLocaleString('pt-PT', { timeZone: 'Africa/Luanda' });
    await enviar(env, user.email, 'Entrada num dispositivo novo', `A tua conta foi aberta num dispositivo novo.\n\n${linha.label}\n${onde}\n${quando} (hora de Luanda)\n\nSe foste tu, não precisas de fazer nada. Se não foste, entra em xirimbimbi.com/jornada, abre Minha conta, Definições, e toca em "Não fui eu". Se não conseguires entrar, escolhe "Pedir novo acesso".`);
  }
  const r = json({ ok: true, device: id });
  const resposta = new Response(r.body, r);
  resposta.headers.append('Set-Cookie', `xiri_ap=${id}; Path=/api/auth; Max-Age=34560000;${/(^|\.)xirimbimbi\.com$/.test(new URL(request.url).hostname) ? ' Domain=xirimbimbi.com;' : ''} HttpOnly; Secure; SameSite=Strict`);
  return resposta;
}
