/* Verificação contra robôs nos pedidos de acesso (Cloudflare Turnstile).
   Envia o token que o Supabase exige quando a protecção CAPTCHA está ligada; desligada, o campo é ignorado. */
(() => {
  const original = window.fetch.bind(window);
  const chave = () => window.XIRI_CONFIG?.TURNSTILE_SITE_KEY || window.XIRI_TURNSTILE_SITE_KEY || '';
  let api;
  const carregar = () => api ||= new Promise((ok, falha) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = ok; s.onerror = () => { api = null; falha(); }; document.head.append(s); });
  async function token() {
    await carregar();
    const caixa = document.createElement('div'); caixa.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:100000'; document.body.append(caixa);
    try { return await new Promise((ok, falha) => { setTimeout(falha, 20000); turnstile.render(caixa, { sitekey: chave(), appearance: 'interaction-only', callback: ok, 'error-callback': falha }); }); }
    finally { caixa.remove(); }
  }
  window.fetch = async (url, op = {}) => {
    const u = String(url?.url || url);
    if (chave() && op.method === 'POST' && typeof op.body === 'string' && /\/auth\/v1\/(token\?grant_type=password|otp|recover|signup|verify|resend)/.test(u)) {
      try { op = { ...op, body: JSON.stringify({ ...JSON.parse(op.body), gotrue_meta_security: { captcha_token: await token() } }) }; } catch { /* sem token: segue como antes */ }
    }
    return original(url, op);
  };
})();
