/* Xirimbimbi v22: subscrição no Substack e ligação directa ao WhatsApp. */
(() => {
  const c = window.SITE_CONFIG || {};
  const n = String(c.WHATSAPP_NUMBER || '').replace(/\D/g, '');
  document.querySelectorAll('.wa-direct').forEach(a => {
    if (!n) { a.hidden = true; return; }
    a.href = 'https://wa.me/' + n + '?text=' + encodeURIComponent('Olá! Vim pelo site xirimbimbi.com.');
  });
  // Abrir por script: a política de segurança do site não deixa um formulário submeter para outro domínio.
  document.querySelectorAll('.footer-subscribe').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const base = String(c.SUBSTACK_URL || 'https://xirimbimbi.substack.com').replace(/\/+$/, '');
    window.open(base + '/subscribe?email=' + encodeURIComponent(f.elements.email.value), '_blank', 'noopener');
  }));
})();

/* Animações de entrada ao rolar (respeita "reduzir movimento"). */
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = document.querySelectorAll('[data-anim]');
  if (!items.length) return;
  document.documentElement.classList.add('anim');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: 0.15 });
  items.forEach(el => io.observe(el));
})();

/* Indicador do carrossel de projectos. */
(() => {
  const track = document.querySelector('.projects'), dots = document.querySelectorAll('.dots i');
  if (!track || !dots.length) return;
  track.addEventListener('scroll', () => {
    const max = track.scrollWidth - track.clientWidth;
    const i = max > 0 ? Math.round(track.scrollLeft / max * (dots.length - 1)) : 0;
    dots.forEach((d, n) => d.classList.toggle('on', n === i));
  }, { passive: true });
})();

/* v25: sinopse visível no cartão do livro. */
document.querySelectorAll('[data-synopsis]').forEach(el => { el.innerHTML = ((window.SITE_CONFIG||{}).JUDAS_SYNOPSIS||[]).map(p => '<p>'+p+'</p>').join(''); });

/* v26: no computador, comprar directamente (usa as mesmas ligações da janela do livro). */
document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => document.getElementById('book-buy-' + b.dataset.buy)?.click()));

/* v27: no telemóvel, a fotografia e o cartão de "Quem sou eu" terminam na mesma linha. */
(() => {
  const img = document.querySelector('.story-photo img'), card = document.querySelector('.story-card');
  if (!img || !card) return;
  const fit = () => {
    img.style.marginTop = card.style.minHeight = '';
    if (innerWidth > 860) return;
    for (let i = 0; i < 4; i++) {
      const d = card.getBoundingClientRect().bottom - img.getBoundingClientRect().bottom;
      if (d > 1) img.style.marginTop = (parseFloat(img.style.marginTop || 0) + d) + 'px';
      else { if (d < -1) card.style.minHeight = (card.offsetHeight - d) + 'px'; break; }
    }
  };
  img.complete ? fit() : img.addEventListener('load', fit);
  addEventListener('resize', fit); document.fonts && document.fonts.ready.then(fit);
})();
