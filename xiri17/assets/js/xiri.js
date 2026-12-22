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
