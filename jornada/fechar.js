// Todos os botões "Fechar" passam a ser um X no topo.
new MutationObserver(() => document.querySelectorAll('button:not(.xis)').forEach(b => {
  if (b.textContent.trim() !== 'Fechar') return;
  b.classList.add('xis'); b.textContent = '×'; b.setAttribute('aria-label', 'Fechar'); b.parentElement.prepend(b);
})).observe(document.body, { childList: true, subtree: true });
