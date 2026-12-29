/* Vendas numa só página: produto ou serviço, total e origem. */
(() => {
  const q = s => document.querySelector(s), SERVICOS = ['Design', 'Direcção criativa'];
  const categoria = n => /criativ/i.test(n) ? SERVICOS[1] : /design|capa|diagram/i.test(n) ? SERVICOS[0] : n;
  const original = window.Vendas;
  window.Vendas = async op => {
    await original(op);
    const { sb, esc } = op, view = q('#view'), vd = view.querySelector('.vd'); if (!vd) return;
    const { de, ate, moeda } = view.dataset, classe = window.vdClasse || 'geral';
    const ler = async p => (await p).data || [];
    const [rpc, manuais, pedidos, produtos, fichas] = await Promise.all([
      ler(sb.rpc('vendas', { p_de: de, p_ate: ate }).range(0, 999)),
      ler(sb.from('vendas_manuais').select('dia,canal,produto,valor,moeda').gte('dia', de).lte('dia', ate)),
      ler(sb.from('orders').select('amount_kz,payment_confirmed_at,products(name)').gte('payment_confirmed_at', de).lte('payment_confirmed_at', ate + 'T23:59:59')),
      ler(sb.from('products').select('name').order('name')), ler(sb.from('contacto_servicos').select('nome'))]);
    const servicos = new Set([...fichas.map(x => x.nome), ...manuais.filter(v => v.canal === 'servico').map(v => v.produto)]);
    const linhas = new Map(), linha = (nome, serv) => { const k = serv ? categoria(nome) : nome; if (!linhas.has(k)) linhas.set(k, { serv, total: 0, origem: {} }); return linhas.get(k); };
    produtos.forEach(p => linha(p.name, false)); SERVICOS.forEach(s => linha(s, true));
    const extra = (await ler(sb.from('servicos').select('nome'))).map(x => x.nome); extra.forEach(s => { linha(s, true); servicos.add(s); });
    const soma = (lista, chave) => lista.filter(v => v.produto === chave).reduce((s, v) => s + Number(v.valor), 0);
    const nomes = new Set([...rpc, ...manuais].map(v => v.produto));
    for (const nome of nomes) {
      const serv = servicos.has(nome) || SERVICOS.includes(nome), l = linha(nome, serv);
      const total = soma(rpc.filter(v => v.moeda === moeda), nome), minhas = manuais.filter(v => v.produto === nome && v.moeda === moeda);
      const origem = {}; minhas.forEach(v => { origem[v.canal] = (origem[v.canal] || 0) + Number(v.valor); });
      const loja = moeda === 'AOA' ? pedidos.filter(o => o.products?.name === nome).reduce((s, o) => s + Number(o.amount_kz || 0), 0) : 0;
      if (loja) origem.angola = (origem.angola || 0) + loja;
      // O que não é registo manual nem pedido de Angola veio da Hotmart.
      const resto = total - Object.values(origem).reduce((s, x) => s + x, 0);
      if (resto > 0.5) origem.hotmart = (origem.hotmart || 0) + resto;
      l.total += total; for (const [c, x] of Object.entries(origem)) l.origem[c] = (l.origem[c] || 0) + x;
    }
    const fmt = n => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: moeda, maximumFractionDigits: 0 }).format(n);
    const CANAL = { hotmart: 'Hotmart', amazon: 'Amazon', angola: 'Angola', servico: 'Ficha' };
    const grupo = (titulo, serv) => { const l = [...linhas].filter(([, v]) => v.serv === serv).sort((a, b) => b[1].total - a[1].total); return `<h3>${titulo}</h3>` + l.map(([nome, v]) => `<div class="vl"><span>${esc(nome)}</span><b>${fmt(v.total)}</b><small>${Object.entries(v.origem).filter(([, x]) => x > 0).map(([c, x]) => `<i>${CANAL[c] || esc(c)} ${fmt(x)}</i>`).join('')}</small></div>`).join(''); };
    const lista = document.createElement('div');
    lista.innerHTML = (classe !== 'servicos' ? grupo('Produtos', false) : '') + (classe !== 'produtos' ? grupo('Serviços', true) : '');
    // O resto do relatório fica recolhido, sem se perder nada.
    const barra = vd.querySelector('.bar'), mais = document.createElement('details'); mais.className = 'vl-mais'; mais.innerHTML = '<summary>Relatório e registos</summary>';
    while (barra.nextSibling) mais.append(barra.nextSibling);
    const mais1 = document.createElement('button'); mais1.type = 'button'; mais1.className = 'btn ad-btn'; mais1.textContent = 'Adicionar'; mais1.onclick = () => window.Adicionar({ sb, esc });
    // A vista Geral é só para ver; criar faz-se em Produtos, Serviços ou no "+".
    if (classe === 'produtos' || classe === 'servicos') vd.append(mais1);
    vd.append(lista, mais);
  };
  // Um só selector para as outras páginas de Vendas, no lugar das duas filas de botões.
  const PAGINAS = [['vendas', 'Resumo'], ['visao', 'Gráficos'], ['painel', 'Indicadores'], ['hotmart', 'Pedidos Hotmart'], ['enc-jornada', 'Pedidos Angola'], ['enc-livro', 'Pedidos do livro'], ['produtos', 'Preços'], ['cupoes', 'Cupões']];
  let actual = 'vendas';
  function abrir(t) {
    actual = t; if (!document.body.classList.contains('em-vendas')) q('#side [data-area="2"]').click();
    const b = q(`#vabas [data-v="${t}"]`) || q(`#sub [data-tab="${t}"]`); if (b) return b.click();
    const s = [...document.querySelectorAll('#sub select')].find(x => x.querySelector(`[value="${t}"]`)); if (s) { s.value = t; s.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function ver() {
    const view = q('#view'); if (!view) return;
    const em = q('#side [data-area="2"]')?.classList.contains('on');
    document.body.classList.toggle('em-vendas', !!em);
    let s = q('#vl-pag');
    if (!s) { s = document.createElement('select'); s.id = 'vl-pag'; s.setAttribute('aria-label', 'Página de vendas'); s.innerHTML = PAGINAS.map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); s.onchange = () => abrir(s.value); view.before(s); }
    if (s.value !== actual) s.value = actual;
  }
  new MutationObserver(ver).observe(q('#app'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  document.addEventListener('click', e => { if (e.isTrusted && e.target.closest('[data-area]')) actual = 'vendas'; }, true);
})();
