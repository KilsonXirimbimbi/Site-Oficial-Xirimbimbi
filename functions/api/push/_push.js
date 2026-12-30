// Web Push (RFC 8291 e 8292) só com WebCrypto: não precisa de instalar nada.
import { db } from '../canais/_comum.js';
const te = new TextEncoder();
export const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const bin = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const junta = (...p) => new Uint8Array(p.flatMap(x => [...new Uint8Array(x)]));
const hkdf = async (sal, ikm, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));

export async function cifrar(sub, texto) {
  const ec = { name: 'ECDH', namedCurve: 'P-256' };
  const eu = await crypto.subtle.generateKey(ec, true, ['deriveBits']);
  const minha = new Uint8Array(await crypto.subtle.exportKey('raw', eu.publicKey)), dele = bin(sub.p256dh);
  const comum = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', dele, ec, false, []) }, eu.privateKey, 256);
  const ikm = await hkdf(bin(sub.auth), comum, junta(te.encode('WebPush: info\0'), dele, minha), 32);
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(sal, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const chave = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cifra = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, junta(te.encode(texto), [2]));
  return junta(sal, [0, 0, 16, 0], [65], minha, cifra);
}

export async function configuracao(env) {
  const ler = async () => { const r = await db(env, '/rest/v1/push_config?id=eq.1&select=*'); if (!r.ok || !r.j?.[0]) throw new Error('Corre database/v73.sql no Supabase.'); return r.j[0]; };
  let c = await ler();
  if (c.publica) return c;
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  await db(env, '/rest/v1/push_config?id=eq.1&publica=is.null', { method: 'PATCH', body: { publica: b64(await crypto.subtle.exportKey('raw', k.publicKey)), privada: await crypto.subtle.exportKey('jwk', k.privateKey) } });
  return ler();
}

export async function enviarPush(env, aviso, para) {
  const c = await configuracao(env);
  const chave = await crypto.subtle.importKey('jwk', c.privada, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const subs = (await db(env, '/rest/v1/push_subs?select=*&user_id=' + (para ? 'eq.' + encodeURIComponent(para) : 'is.null'))).j || [];
  // Aparelho com a área aberta não recebe (o teste e a segurança passam sempre).
  const fora = aviso.sempre ? subs : subs.filter(s => !(Date.parse(s.aberto_ate) > Date.now()));
  const res = await Promise.all(fora.map(async s => {
    try {
      const corpo = [{ typ: 'JWT', alg: 'ES256' }, { aud: new URL(s.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://xirimbimbi.com' }].map(x => b64(te.encode(JSON.stringify(x)))).join('.');
      const jwt = corpo + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, te.encode(corpo)));
      const r = await fetch(s.endpoint, { method: 'POST', headers: { Authorization: `vapid t=${jwt}, k=${c.publica}`, 'Content-Encoding': 'aes128gcm', TTL: '86400', Urgency: 'high' }, body: await cifrar(s, JSON.stringify(aviso)) });
      if (r.status === 404 || r.status === 410) await db(env, '/rest/v1/push_subs?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'DELETE' });
      return r.ok;
    } catch { return false; }
  }));
  return res.filter(Boolean).length;
}
