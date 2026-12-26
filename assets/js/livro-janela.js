// Janela do livro: sinopse sem foto e os dois botões de compra.
(() => {
  const c = window.SITE_CONFIG || {};
  const ao = c.JUDAS_ANGOLA_URL || (c.WHATSAPP_NUMBER ? 'https://wa.me/' + c.WHATSAPP_NUMBER + '?text=' + encodeURIComponent(c.WHATSAPP_MESSAGE || '') : '');
  const az = c.JUDAS_AMAZON_URL || '';
  const botoes = `<a class="btn btn-red" href="${ao}" target="_blank" rel="noopener">Comprar em Angola</a><a class="btn lj-az" href="${az}" target="_blank" rel="noopener">Comprar na Amazon</a>`;
  document.querySelectorAll('.lv-compra').forEach(el => { el.innerHTML = botoes; });
  const d = document.createElement('dialog'); d.className = 'lj'; d.setAttribute('aria-label', 'Sinopse do livro'); d.tabIndex = -1;
  d.innerHTML = `<button type="button" class="lj-x" aria-label="Fechar">×</button>${(c.JUDAS_SYNOPSIS || []).map(p => '<p>' + p + '</p>').join('')}<div class="lj-b">${botoes}</div>`;
  document.body.appendChild(d);
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('.lj-x')) d.close(); });
  document.querySelectorAll('[data-livro]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); d.showModal(); d.focus(); d.scrollTop = 0; }));
})();
