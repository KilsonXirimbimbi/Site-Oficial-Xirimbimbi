// Troca os textos "A carregar…" por um esqueleto da página.
new MutationObserver(() => document.querySelectorAll('p,div').forEach(e => {
  if (!e.children.length && /^\s*A (carregar|entrar|verificar)/.test(e.textContent)) { e.className += ' esq'; e.setAttribute('aria-label', e.textContent.trim()); e.innerHTML = '<i></i><i></i><i></i><i></i>'; }
})).observe(document.documentElement, { childList: true, subtree: true });
