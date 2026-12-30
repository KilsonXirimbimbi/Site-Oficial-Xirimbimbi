// Imagem do cartão do CLUBI, escolhida no painel (CLUBI → Configurações).
(async () => {
  const c = window.SITE_CONFIG || {}, img = document.getElementById('clubi-card');
  if (!img || !c.SUPABASE_URL) return;
  try {
    const r = await fetch(c.SUPABASE_URL + '/rest/v1/rpc/clubi_publico', { method: 'POST', headers: { apikey: c.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + c.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: '{}' });
    const u = r.ok && (await r.json())?.card;
    if (/^https:\/\//i.test(u || '')) { img.onload = () => { img.hidden = false; img.parentElement.style.border = '0'; }; img.src = u; }
  } catch { /* sem imagem, fica o espaço */ }
})();
