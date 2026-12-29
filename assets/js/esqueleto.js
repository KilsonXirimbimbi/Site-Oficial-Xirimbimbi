// Troca os textos "A carregar…" por um esqueleto da página.
new MutationObserver(() => document.querySelectorAll('p,div').forEach(e => {
  if (!e.children.length && !e.closest('.wait') && /^\s*A (carregar|entrar|verificar)/.test(e.textContent)) { e.className += ' esq'; if (location.pathname.startsWith('/admin') || e.closest('dialog,.lista')) e.dataset.forma = 'lista'; e.dataset.f = location.pathname.startsWith('/admin') || e.closest('dialog') || document.querySelector('[data-section=mensagens].active') ? 'lista' : 'cartoes'; e.setAttribute('aria-label', e.textContent.trim()); e.innerHTML = '<i></i><i></i><i></i><i></i>'; }
})).observe(document.documentElement, { childList: true, subtree: true });
