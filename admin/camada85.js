/* Fase 85: a notificação leva ao item exacto (marcado e à vista), sem substituir o admin.js. */
(() => {
  'use strict';
  let sb, parar;
  const base = () => sb = sb || window.supabase.createClient(window.SITE_CONFIG.SUPABASE_URL, window.SITE_CONFIG.SUPABASE_ANON_KEY);
  const marcar = n => {
    n.scrollIntoView({ block: 'center', behavior: 'smooth' });
    n.style.outline = '3px solid #e7bd48'; n.style.outlineOffset = '3px';
    setTimeout(() => { n.style.outline = n.style.outlineOffset = ''; }, 6000);
  };
  async function levar(endereco) {
    const u = new URL(endereco, location.origin), ver = u.searchParams.get('ver'), id = u.searchParams.get('id');
    let alvo;
    if (ver === 'comentarios' && id) {
      const r = await base().from('comentarios').select('id').eq('capitulo', id).order('criado', { ascending: false }).limit(1);
      const c = r.data?.[0]?.id; if (!c) return;
      alvo = () => document.querySelector(`#view form[data-id="${CSS.escape(String(c))}"]`);
    } else if (ver === 'mensagens') alvo = () => document.querySelector('#cx-lista > *');
    else return;
    clearInterval(parar);
    const fim = Date.now() + 15000;
    parar = setInterval(() => { const n = alvo(); if (n) marcar(n); if (n || Date.now() > fim) clearInterval(parar); }, 300);
  }
  if (location.search.includes('ver=')) levar(location.href).catch(() => {});
  navigator.serviceWorker?.addEventListener('message', e => { const d = String(e.data?.abrir || ''); if (d.startsWith('/admin/')) levar(d).catch(() => {}); });
})();
