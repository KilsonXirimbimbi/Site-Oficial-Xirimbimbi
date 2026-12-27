/* Capítulos numa janela por cima da página, em carrossel: "Mapa" ou "Capítulo e notas". */
window.XiriJanela = function (id, vista, h) {
  document.querySelector('.jan')?.remove();
  const { chapters, esc, safe, para, nos } = h;
  let i = Math.max(0, chapters.findIndex(c => String(c.id) === String(id)));
  const d = document.createElement('div'); d.className = 'jan'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.tabIndex = -1;
  d.innerHTML = '<div class="jan-caixa"><header><span></span><button data-x aria-label="Fechar">×</button></header><div class="jan-faixa"></div><footer><button data-p="-1" aria-label="Capítulo anterior">‹</button><b></b><button data-p="1" aria-label="Capítulo seguinte">›</button></footer></div>';
  const faixa = d.querySelector('.jan-faixa');
  const fechar = () => { d.remove(); document.body.style.overflow = ''; };
  const contar = () => d.querySelector('footer b').textContent = `${i + 1} de ${chapters.length}`;
  const ir = (n, suave = true) => { i = Math.min(Math.max(n, 0), chapters.length - 1); faixa.scrollTo({ left: i * faixa.clientWidth, behavior: suave ? 'smooth' : 'auto' }); contar(); };
  const desenhar = () => {
    faixa.textContent = '';
    chapters.forEach((ch, n) => {
      const s = document.createElement('section'), hot = safe(h.hot(ch)), mapa = safe(ch.map_image_url);
      s.innerHTML = `<small>Capítulo ${n + 1}</small><h2>${esc(ch.title)}</h2>`
        + (mapa ? `<button type="button" class="jan-mapa" aria-label="Ver o mapa em ecrã inteiro"><img loading="lazy" src="${mapa}" alt="Mapa de ${esc(ch.title)}"></button>`
          : nos(ch).map(x => `<p><b>${esc(x.title)}</b><br>${esc(x.body || '')}</p>`).join('') || '<p>O mapa deste capítulo ainda não está disponível.</p>')
        + (hot ? `<a class="action primary" href="${hot}" target="_blank" rel="noopener">Ver capítulo na íntegra</a>` : '') + h.ligacoes(ch);
      const m = s.querySelector('.jan-mapa'); if (m) m.onclick = () => window.XiriEcra(mapa, 'Mapa de ' + ch.title);
      const b = h.notas(ch, fechar); if (b) s.append(b);
      faixa.append(s);
    });
    ir(i, false);
  };
  d.onclick = e => { const b = e.target.closest('button'); if (e.target === d || b?.hasAttribute('data-x')) fechar(); else if (b?.dataset.p) ir(i + +b.dataset.p); };
  d.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') fechar(); if (e.key === 'ArrowLeft') ir(i - 1); if (e.key === 'ArrowRight') ir(i + 1); };
  faixa.onscroll = () => { const n = Math.round(faixa.scrollLeft / faixa.clientWidth); if (n !== i) { i = n; contar(); } };
  document.body.append(d); document.body.style.overflow = 'hidden'; desenhar(); d.focus();
  const u = vista === 'mapa' && safe(chapters[i]?.map_image_url); if (u) window.XiriEcra(u, 'Mapa de ' + chapters[i].title);
};
/* Mapa em ecrã inteiro. No telemóvel ao alto, roda por CSS (funciona também no iPhone). */
window.XiriEcra = function (src, alt) {
  const e = document.createElement('div'); e.className = 'ecra'; e.tabIndex = -1; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true');
  e.innerHTML = '<div class="ecra-rodar"><img></div><button type="button" class="ecra-x">× Fechar</button>';
  const img = e.querySelector('img'); img.src = src; img.alt = alt;
  e.querySelector('button').onclick = () => e.remove();
  e.onkeydown = k => { k.stopPropagation(); if (k.key === 'Escape') e.remove(); };
  document.body.append(e); e.focus();
};
