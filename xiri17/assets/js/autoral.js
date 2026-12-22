/* Xirimbimbi — animações discretas ao rolar. O logo nunca é animado.
   Sem JavaScript, ou com "reduzir movimento", tudo aparece normalmente. */
(function () {
  var d = document, de = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) de.classList.add('js');
  function ready(fn) { d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', fn) : fn(); }
  ready(function () {
    if (reduce) return;
    var map = [
      ['.block-title, .section-head, .split > *, .tile-lead, .feature-copy', 'up'],
      ['.work-word', 'left'], ['.proj', 'up'], ['.story2-photo', 'left'], ['.story2-text', 'right'],
      ['.lit-cover', 'zoom'], ['.lit-buy', 'up'], ['.lit-ghost', 'zoom'], ['.feature-media', 'left'],
      ['.do-card', 'up'], ['.mini', 'right'], ['.tile', 'up'], ['.vid', 'zoom'], ['.work-card', 'up'],
      ['.component-card', 'up'], ['.enter-only .btn', 'zoom'], ['.footer .socials, .footer-line', 'up']
    ];
    var els = [];
    map.forEach(function (m) {
      d.querySelectorAll(m[0]).forEach(function (el) {
        if (el.hasAttribute('data-reveal') || el.closest('.masthead')) return;
        el.setAttribute('data-reveal', m[1]);
        var sib = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) { return c.getAttribute('data-reveal'); }) : [];
        el.style.setProperty('--d', Math.max(0, sib.indexOf(el)) * 110 + 'ms');
        els.push(el);
      });
    });
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) { io.observe(e); });
    // paralaxe suave só na fotografia do hero
    var img = d.querySelector('.masthead-photo img'), ticking = false;
    if (img) window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { var y = Math.min(window.scrollY, 900); img.style.setProperty('--py', (y * 0.12).toFixed(1) + 'px'); ticking = false; });
    }, { passive: true });
  });
})();

/* v15.1: os cartões assentam como folhas à medida que entram no ecrã */
document.addEventListener('DOMContentLoaded',()=>{
  if(!('IntersectionObserver' in window))return;
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visto');io.unobserve(e.target);}}),{threshold:.08});
  document.querySelectorAll('.proj,.component-card').forEach((el,i)=>{el.style.setProperty('--i',i%3);el.classList.add('camada');io.observe(el);});
});

/* v17: balão de WhatsApp e subscrição por e-mail */
document.addEventListener('DOMContentLoaded',()=>{
  const c=window.SITE_CONFIG||{};
  if(c.WHATSAPP_NUMBER){const a=document.createElement('a');a.className='zap';a.href='https://wa.me/'+String(c.WHATSAPP_NUMBER).replace(/\D/g,'')+'?text='+encodeURIComponent('Olá! Vim pelo site xirimbimbi.com.');a.target='_blank';a.rel='noopener';a.setAttribute('aria-label','Falar no WhatsApp');
    a.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.6-4.6A8.5 8.5 0 1 1 8 19.6L3 21z"/><path d="M9 8.5c0 3.5 3 6.500 6.5 6.5l1-1.500-2.200-1-1 1c-1.200-.500-2.300-1.600-2.800-2.800l1-1-1-2.200z"/></svg>';document.body.appendChild(a);}
  const s=document.querySelector('.footer .socials');
  if(s&&c.SUBSTACK_URL){const f=document.createElement('form');f.className='assinar';f.innerHTML='<input type="email" name="email" required autocomplete="email" placeholder="O teu e-mail" aria-label="O teu e-mail"><button type="submit">Subscrever</button>';
    f.addEventListener('submit',e=>{e.preventDefault();window.open(c.SUBSTACK_URL+'/subscribe?email='+encodeURIComponent(f.email.value),'_blank','noopener');});s.after(f);}
});
