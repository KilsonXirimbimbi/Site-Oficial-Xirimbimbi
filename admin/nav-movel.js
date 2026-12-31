/* Barra de tarefas (telemóvel e PC). Usa os botões que o painel já tem: não cria rotas nem dados. */
(() => {
  const movel = matchMedia('(max-width:800px)'), q = (s, r = document) => r.querySelector(s), body = document.body;
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const esperar = (sel, fn, n = 50) => { const el = q(sel); if (el) return fn(el); if (n) setTimeout(() => esperar(sel, fn, n - 1), 100); };
  const ir = (area, tab, sel, fn) => { q(`#side [data-area="${area}"]`).click(); q(`#sub [data-tab="${tab}"]`).click(); if (sel) esperar(sel, fn); };
  const abrir = el => { const d = el.closest('details'); if (d) d.open = true; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true }); };

  const novaVenda = () => ir(3, 'vendas', '#view form[data-v] input', abrir);
  const novoCliente = () => ir(2, 'contactos', '#view #new', b => b.click());
  const compromisso = () => ir(0, 'agenda', '.ag [data-novo]', b => b.click());
  const relatorio = () => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith('Baixar relatório')); if (b) b.click(); };
  const buscar = () => ir(2, 'clientes', '#cl-q', () => setTimeout(() => q('.nm-busca')?.focus(), 50));
  const enviarVarios = () => { if (window.XiriVarios) return window.XiriVarios(); const sc = document.createElement('script'); sc.src = '/admin/envio-varios.js?v=800'; sc.onload = () => window.XiriVarios(); document.head.append(sc); };
  const ACOES = [['Enviar a várias pessoas', enviarVarios], ['Novo pedido', novaVenda], ['Compromisso', compromisso], ['Relatório', relatorio], ['Cliente', novoCliente]];
  const ATALHOS = [['Nova venda', novaVenda], ['Buscar cliente', buscar], ['Últimos pedidos', () => ir(3, 'vendas')]];
  const ABAS = [[0, 'Hoje', 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18'], [2, 'Pessoas', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-7 16-7 16 0'], null, [3, 'Vendas', 'M4 20V10m6 10V4m6 16v-7m4 7H2'], [8, 'Mensagens', 'M4 4h16v12H9l-5 4z']];

  let barra, menu;
  const fechar = () => { if (menu) menu.hidden = true; barra?.classList.remove('aberta'); };
  function mostrar(lista, centro) {
    menu.innerHTML = lista.map(([t], i) => `<button type="button" data-i="${i}">${t}</button>`).join('');
    menu.hidden = false; if (centro) barra.classList.add('aberta');
    menu.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { fechar(); lista[b.dataset.i][1](); } };
  }
  function marcar() {
    const on = q('#side [data-area].on'), i = on ? +on.dataset.area : -1;
    let pos = -1;
    barra.querySelectorAll('[data-a]').forEach(b => { const sim = +b.dataset.a === i; b.classList.toggle('on', sim); if (sim) pos = [...barra.children].indexOf(b) - 1; b.setAttribute('aria-current', sim ? 'page' : 'false'); });
    const m = q('.nm-marca', barra); m.style.opacity = pos < 0 ? 0 : 1; m.style.transform = `translateX(${Math.max(pos, 0) * 100}%)`;
  }
  function montar() {
    barra = document.createElement('nav'); barra.className = 'nm'; barra.setAttribute('aria-label', 'Navegação');
    barra.innerHTML = '<i class="nm-marca"></i>' + ABAS.map(a => a ? `<button type="button" data-a="${a[0]}">${svg(a[2])}<span>${a[1]}</span></button>` : `<button type="button" class="nm-mais" aria-label="Mais">${svg('M12 5v14M5 12h14')}<span>Mais</span></button>`).join('');
    menu = document.createElement('div'); menu.className = 'nm-menu'; menu.hidden = true;
    body.append(menu, barra);
    let t, longo = false;
    barra.onpointerdown = e => { longo = false; const b = e.target.closest('[data-a]'); if (b) t = setTimeout(() => { longo = true; navigator.vibrate?.(15); mostrar(ATALHOS); }, 500); };
    barra.onpointerup = barra.onpointerleave = barra.onpointercancel = () => clearTimeout(t);
    barra.oncontextmenu = e => e.preventDefault();
    barra.onclick = e => {
      const b = e.target.closest('button'); if (!b || longo) return;
      b.classList.remove('nm-toque'); void b.offsetWidth; b.classList.add('nm-toque');
      if (b.classList.contains('nm-mais')) return barra.classList.contains('aberta') ? fechar() : mostrar(ACOES, true);
      fechar(); q(`#side [data-area="${b.dataset.a}"]`).click(); scrollTo(0, 0);
    };
    const obs = new MutationObserver(() => { marcar(); body.classList.toggle('nm-lado', q('#side').classList.contains('open')); });
    obs.observe(q('#side'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    // Pesquisa ao alcance do polegar: escreve na caixa de pesquisa que o ecrã já tem.
    const busca = document.createElement('input'); busca.type = 'search'; busca.className = 'nm-busca'; busca.hidden = true; body.append(busca);
    let origem = null;
    const ligar = () => {
      const el = q('#view :is(#s,#cl-q,#lp-q,#lm-q,#crm-q,#cp-q,#cx-q)');
      if (el === origem) return;
      origem = el; busca.hidden = !el; el?.classList.add('nm-oculta');
      if (el) { busca.value = el.value; busca.placeholder = el.placeholder; busca.setAttribute('aria-label', el.placeholder); }
    };
    busca.oninput = () => { if (!origem) return; origem.value = busca.value; origem.dispatchEvent(new Event('input', { bubbles: true })); };
    new MutationObserver(ligar).observe(q('#view'), { childList: true, subtree: true }); ligar();
    body.classList.add('nm-on'); marcar();
  }
  const ver = () => { if (q('#side') && (!barra || !body.contains(barra))) montar(); };
  new MutationObserver(ver).observe(q('#app'), { childList: true }); ver();

  let antes = 0;
  addEventListener('scroll', () => {
    if (!barra) return;
    const y = scrollY, marca = q('.top .brand'), aba = q('#sub [data-tab].on');
    if (Math.abs(y - antes) > 6) { antes = y; fechar(); }
    if (marca && movel.matches) { const t = y > 70 && aba ? aba.firstChild.textContent : 'XIRIMBIMBI'; if (marca.textContent !== t) marca.textContent = t; marca.classList.toggle('nm-titulo', t !== 'XIRIMBIMBI'); }
  }, { passive: true });
  addEventListener('pointerdown', e => { if (!e.target.closest('.nm, .nm-menu')) fechar(); });

  // Deslizar: muda de separador; a partir da margem esquerda volta (só na aplicação instalada).
  let x0, y0, alvo;
  const rola = el => { for (; el && el !== body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };
  addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; alvo = e.target; }, { passive: true });
  addEventListener('touchend', e => {
    if (!barra || !movel.matches || !q('#modal').hidden) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy)) return;
    if (x0 < 24) { if (dx > 0 && matchMedia('(display-mode:standalone)').matches) history.back(); return; }
    if (!alvo.closest('#view') || alvo.closest('.ag, input, textarea, select') || rola(alvo)) return;
    const abas = [...document.querySelectorAll('#sub [data-g]:not([hidden]) [data-tab]')], i = abas.findIndex(b => b.classList.contains('on')), n = abas[i + (dx < 0 ? 1 : -1)];
    if (i < 0 || !n) return;
    n.click(); q('#view').animate([{ transform: `translateX(${dx < 0 ? 40 : -40}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }, { passive: true });
})();
document.head.append(Object.assign(document.createElement('script'), { src: '/admin/camada81.js?v=810' }));

/* Fase 85 */
document.head.append(Object.assign(document.createElement('script'), { src: '/admin/camada85.js?v=850' }));
