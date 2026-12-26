/* Capítulos numa janela por cima da página, em carrossel: "Mapa" ou "Capítulo e notas". */
window.XiriJanela = function (id, vista, h) {
  document.querySelector('.jan')?.remove();
  const { chapters, esc, safe, para, nos } = h;
  let i = Math.max(0, chapters.findIndex(c => String(c.id) === String(id)));
  const d = document.createElement('div'); d.className = 'jan'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.tabIndex = -1;
  d.innerHTML = '<div class="jan-caixa"><header><button data-v="mapa">Mapa</button><button data-v="info">Capítulo e notas</button><span></span><button data-x aria-label="Fechar">×</button></header><div class="jan-faixa"></div><footer><button data-p="-1" aria-label="Capítulo anterior">‹</button><b></b><button data-p="1" aria-label="Capítulo seguinte">›</button></footer></div>';
  const faixa = d.querySelector('.jan-faixa');
  const fechar = () => { d.remove(); document.body.style.overflow = ''; };
  const contar = () => d.querySelector('footer b').textContent = `${i + 1} de ${chapters.length}`;
  const ir = (n, suave = true) => { i = Math.min(Math.max(n, 0), chapters.length - 1); faixa.scrollTo({ left: i * faixa.clientWidth, behavior: suave ? 'smooth' : 'auto' }); contar(); };
  const desenhar = v => {
    d.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    faixa.textContent = '';
    chapters.forEach((ch, n) => {
      const s = document.createElement('section'), hot = safe(h.hot(ch)), mapa = safe(ch.map_image_url);
      const ver = hot ? `<a class="action primary" href="${hot}" target="_blank" rel="noopener">Assistir capítulo na íntegra</a>` : '';
      s.innerHTML = `<small>Capítulo ${n + 1}</small><h2>${esc(ch.title)}</h2>` + (v === 'mapa'
        ? ver + (mapa ? `<img loading="lazy" src="${mapa}" alt="Mapa de ${esc(ch.title)}">` : '') + (nos(ch).map(x => `<p><b>${esc(x.title)}</b><br>${esc(x.body || '')}</p>`).join('') || (mapa ? '' : '<p>O mapa deste capítulo ainda não está disponível.</p>'))
        : `${safe(ch.cover_url) ? `<img loading="lazy" src="${safe(ch.cover_url)}" alt="">` : ''}${ver}${ch.summary ? `<p><b>${esc(ch.summary)}</b></p>` : ''}${para(ch.body)}${h.ligacoes(ch)}`);
      if (v === 'info') { const b = h.notas(ch, fechar); if (b) s.append(b); }
      faixa.append(s);
    });
    ir(i, false);
  };
  d.onclick = e => { const b = e.target.closest('button'); if (e.target === d || b?.hasAttribute('data-x')) fechar(); else if (b?.dataset.v) desenhar(b.dataset.v); else if (b?.dataset.p) ir(i + +b.dataset.p); };
  d.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') fechar(); if (e.key === 'ArrowLeft') ir(i - 1); if (e.key === 'ArrowRight') ir(i + 1); };
  faixa.onscroll = () => { const n = Math.round(faixa.scrollLeft / faixa.clientWidth); if (n !== i) { i = n; contar(); } };
  document.body.append(d); document.body.style.overflow = 'hidden'; desenhar(vista); d.focus();
};
