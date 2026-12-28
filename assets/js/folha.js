/* Janelas no telemóvel como no iPhone: sobem de baixo, deslizam livremente e fecham puxando para baixo. */
(() => {
  const FOLHAS = [['.modal .dialog', '[data-close]'], ['.jan-caixa', '[data-x]'], ['aside', '#fechar'], ['dialog[open]:not(.ecra)', '[data-close],[data-x],.x,[aria-label^="Fechar"]']];
  const css = document.createElement('style');
  css.textContent = `@media(max-width:800px){
.modal{align-items:flex-end!important;padding:36px 0 0!important;overflow:hidden!important}
.modal .dialog{max-height:calc(100dvh - 36px);overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;border-radius:22px 22px 0 0!important;padding-bottom:calc(28px + env(safe-area-inset-bottom,0px));animation:folha .35s cubic-bezier(.22,.8,.24,1)}
.modal .dialog::before,aside:has(>#fechar)::before{content:"";display:block;width:40px;height:5px;border-radius:3px;background:#ffffff55;margin:-8px auto 12px}
.jan{align-items:flex-end!important;padding:28px 0 0!important}.jan-caixa{height:calc(100dvh - 28px)!important;border-radius:22px 22px 0 0!important}
aside:has(>#fechar){overscroll-behavior:contain;border-radius:22px 22px 0 0;animation:folha .35s cubic-bezier(.22,.8,.24,1)}
}
@keyframes folha{from{translate:0 40%;opacity:.4}}
@media(prefers-reduced-motion:reduce){.modal .dialog,aside{animation:none!important}}`;
  document.head.append(css);

  let f = null;
  addEventListener('touchstart', e => {
    f = null;
    if (innerWidth > 800 || e.touches.length > 1 || e.target.closest('input,textarea,select,[contenteditable],canvas,iframe')) return;
    for (const [sel, fecho] of FOLHAS) {
      const el = e.target.closest(sel); if (!el) continue;
      // Só se puxa a janela quando o conteúdo já está no topo.
      for (let n = e.target; n && n !== el.parentElement; n = n.parentElement) if (n.scrollTop > 0) return;
      const botao = el.querySelector(fecho); if (!botao) return;
      f = { el, botao, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), dy: 0, a: false };
      return;
    }
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (!f) return;
    const dx = e.touches[0].clientX - f.x, dy = e.touches[0].clientY - f.y;
    if (!f.a) { if (Math.hypot(dx, dy) < 8) return; if (dy <= 0 || dy < Math.abs(dx) * 1.3) { f = null; return; } f.a = true; f.el.style.transition = 'none'; }
    e.preventDefault(); f.dy = Math.max(0, dy); f.el.style.translate = '0 ' + f.dy + 'px';
  }, { passive: false });
  const largar = () => {
    if (!f?.a) { f = null; return; }
    const { el, botao, dy, t } = f; f = null;
    const fecha = dy > 130 || (dy > 40 && dy / (Date.now() - t) > 0.6);
    el.style.transition = 'translate .25s cubic-bezier(.22,.8,.24,1)'; el.style.translate = fecha ? '0 100%' : '0 0';
    setTimeout(() => { el.style.transition = el.style.translate = ''; if (fecha) botao.click(); }, 250);
  };
  addEventListener('touchend', largar, { passive: true });
  addEventListener('touchcancel', largar, { passive: true });
})();
