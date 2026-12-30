(() => {
const CANAIS = { hotmart: 'Hotmart', amazon: 'Amazon', angola: 'Angola', servico: 'Serviços' };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let tipo = 'mes', ref = iso(new Date()), moeda = 'AOA';
function intervalo(t, r, atras = 0) {
  const [y, m, d] = r.split('-').map(Number);
  if (t === 'dia') return [new Date(y, m - 1, d - atras), new Date(y, m - 1, d - atras)];
  if (t === 'semana') { const i = d - (new Date(y, m - 1, d).getDay() + 6) % 7 - 7 * atras; return [new Date(y, m - 1, i), new Date(y, m - 1, i + 6)]; }
  if (t === 'mes') return [new Date(y, m - 1 - atras, 1), new Date(y, m - atras, 0)];
  return [new Date(y - atras, 0, 1), new Date(y - atras, 11, 31)];
}
window.Vendas = async ({ sb, esc, toast }) => {
  const view = document.getElementById('view');
  const [a, b] = intervalo(tipo, ref), [pa, pb] = intervalo(tipo, ref, 1), mes = iso(new Date(a.getFullYear(), a.getMonth(), 1));
  let todas = [];
  for (let i = 0; ; i += 1000) { const { data, error } = await sb.rpc('vendas', { p_de: iso(pa), p_ate: iso(b) }).range(i, i + 999); if (error) return view.innerHTML = `<h2>Vendas</h2><p>Não foi possível carregar. Confirma que correste o ficheiro v91 no Supabase. (${esc(error.message)})</p>`; todas.push(...data); if (data.length < 1000) break; }
  // Serviço = o que foi vendido a partir da ficha de um contacto; o resto conta como produto.
  const servicos = new Set(((await sb.from('contacto_servicos').select('nome')).data || []).map(x => x.nome)), classe = window.vdClasse || 'geral';
  if (classe !== 'geral') todas = todas.filter(v => servicos.has(v.produto) === (classe === 'servicos'));
  const moedas = [...new Set(['AOA', 'USD', 'EUR', 'BRL', ...todas.map(v => v.moeda)])];
  const nesta = todas.filter(v => v.moeda === moeda), act = nesta.filter(v => v.dia >= iso(a)), ant = nesta.filter(v => v.dia <= iso(pb));
  const soma = l => l.reduce((s, v) => s + Number(v.valor), 0), unid = l => l.reduce((s, v) => s + v.quantidade, 0);
  const fmt = n => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: moeda, maximumFractionDigits: 0 }).format(n);
  const total = soma(act), antes = soma(ant);
  const [juizo, cor] = !total && !antes ? ['Sem vendas neste período.', 'medio'] : total >= antes ? ['A subir em relação ao período anterior.', 'bom'] : ['A descer em relação ao período anterior.', 'mau'];
  const barras = obj => { const l = Object.entries(obj).sort((x, y) => y[1] - x[1]), max = l[0]?.[1] || 1; return l.map(([k, v]) => `<div class="vd-b"><span>${esc(k)}</span><i style="width:${v / max * 100}%"></i><b>${fmt(v)}</b></div>`).join('') || '<p>Sem dados.</p>'; };
  const grupo = (l, f) => l.reduce((o, v) => (o[f(v)] = (o[f(v)] || 0) + Number(v.valor), o), {});
  // Evolução: por mês no ano, por dia nos outros períodos.
  const serie = (l, i, f) => { const n = tipo === 'ano' ? 12 : Math.round((f - i) / 864e5) + 1; const s = Array(n).fill(0); l.forEach(v => { const d = new Date(v.dia + 'T00:00'); const k = tipo === 'ano' ? d.getMonth() : Math.round((d - i) / 864e5); if (k >= 0 && k < n) s[k] += Number(v.valor); }); return s; };
  const s1 = serie(act, a, b), s0 = serie(ant, pa, pb), n = Math.max(s1.length, s0.length), max = Math.max(1, ...s1, ...s0), w = 600 / n;
  const graf = `<svg viewBox="0 0 600 190" role="img" aria-label="Evolução das vendas">${Array.from({ length: n }, (_, i) => `<rect x="${i * w + w * .1}" y="${170 - (s0[i] || 0) / max * 160}" width="${w * .4}" height="${(s0[i] || 0) / max * 160}" fill="#8a7a6a"/><rect x="${i * w + w * .5}" y="${170 - (s1[i] || 0) / max * 160}" width="${w * .4}" height="${(s1[i] || 0) / max * 160}" fill="#e7bd48"><title>${fmt(s1[i] || 0)}</title></rect>${n < 13 || i % 5 === 0 ? `<text x="${i * w + w / 2}" y="186" text-anchor="middle" font-size="11" fill="currentColor">${i + 1}</text>` : ''}`).join('')}</svg>`;
  const ga = grupo(act, v => v.produto), gb = grupo(ant, v => v.produto), dicas = [];
  for (const p of new Set([...Object.keys(ga), ...Object.keys(gb)])) { const x = ga[p] || 0, y = gb[p] || 0;
    if (y && x < y * .8) dicas.push(`Em baixa: ${p} (${fmt(y)} para ${fmt(x)}). Fazer: contactar quem mostrou interesse, rever a oferta e publicar um conteúdo sobre ele esta semana.`);
    else if (x > y * 1.2) dicas.push(`Em alta: ${p} (${fmt(y)} para ${fmt(x)}). Manter o que estás a fazer e pedir testemunhos a quem comprou.`); }
  if (!dicas.length) dicas.push('Ainda não há variações que justifiquem uma sugestão. Regista todas as vendas para comparar.');
  const contactos = (await sb.from('contacts').select('status').limit(1000)).data || [], estados = contactos.reduce((o, c) => (o[c.status] = (o[c.status] || 0) + 1, o), {}), maior = Math.max(1, ...Object.values(estados));
  const nomes = { dia: 'Diário', semana: 'Semanal', mes: 'Mensal', ano: 'Anual' };
  const opc = (o, s) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === s ? ' selected' : ''}>${v}</option>`).join('');
  const moedasO = Object.fromEntries(moedas.map(m => [m, m]));
  Object.assign(view.dataset, { de: iso(a), ate: iso(b), moeda });
  view.innerHTML = `<div class="vd"><h2>Vendas</h2>
  <div class="vd-classe vd-nao">${[['geral', 'Geral'], ['produtos', 'Produtos'], ['servicos', 'Serviços']].map(([k, t]) => `<button type="button" class="btn ghost" data-classe="${k}" aria-pressed="${k === classe}">${t}</button>`).join('')}</div>
  <div class="bar vd-nao"><select data-t>${opc(nomes, tipo)}</select><input type="date" data-r value="${ref}"><select data-m>${opc(moedasO, moeda)}</select></div>
  <p><b>Relatório ${nomes[tipo].toLowerCase()}</b>, ${a.toLocaleDateString('pt-PT')} a ${b.toLocaleDateString('pt-PT')}, valores em ${moeda}</p>
  <p class="vd-j ${cor}">${juizo}</p>
  <div class="vd-k">${[['Total vendido', fmt(total)], ['Período anterior', fmt(antes)], ['Variação', antes ? Math.round((total / antes - 1) * 100) + '%' : 'sem base'], ['Unidades', unid(act)], ['Média por venda', fmt(act.length ? total / act.length : 0)]].map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
  <section><h3>Evolução (cinzento: anterior; amarelo: actual)</h3>${graf}</section>
  <section><h3>Sugestões</h3><ul>${dicas.map(d => `<li>${esc(d)}</li>`).join('')}</ul></section>
  <section><h3>Contactos por estado (todos)</h3>${Object.entries(estados).map(([k, n]) => `<div class="vd-b"><span>${esc(k)}</span><i style="width:${n / maior * 100}%"></i><b>${n}</b></div>`).join('') || '<p>Sem contactos.</p>'}</section>
  <section><h3>Por canal</h3>${barras(grupo(act, v => CANAIS[v.canal]))}</section>
  <section><h3>Por produto ou serviço</h3>${barras(grupo(act, v => v.produto))}</section>
  <section><h3>Vendas do período</h3><table><thead><tr><th>Data</th><th>Canal</th><th>Produto</th><th>Qtd.</th><th>Valor</th><th class="vd-nao"></th></tr></thead><tbody>${act.map(v => `<tr><td>${v.dia.split('-').reverse().join('/')}</td><td>${CANAIS[v.canal]}</td><td>${esc(v.produto)}</td><td>${v.quantidade}</td><td>${fmt(v.valor)}</td><td class="vd-nao"><button class="btn ghost" data-cp="${act.indexOf(v)}">Comprovativo</button> ${v.id ? `<button class="btn ghost" data-x="${v.id}">Apagar</button>` : ''}</td></tr>`).join('')}</tbody></table></section>
  <details class="panel vd-nao"><summary>Registar venda (Amazon, serviços ou outra)</summary><form data-v><label>Data<input type="date" name="dia" value="${iso(new Date())}" required></label><label>Canal<select name="canal">${opc(CANAIS, 'amazon')}</select></label><label>Produto ou serviço<input name="produto" required></label><label>Quantidade<input type="number" name="quantidade" min="1" value="1" required></label><label>Valor total<input type="number" name="valor" min="0" step="0.01" required></label><label>Moeda<select name="moeda">${opc(moedasO, moeda)}</select></label><label>E-mail do cliente<input type="email" name="email"></label><button class="btn">Guardar venda</button></form><p class="muted small">Hotmart e encomendas pagas de Angola entram sozinhas. Não as registes outra vez.</p></details>
  </div>`;
  const de = () => window.Vendas({ sb, esc, toast }), q = s => view.querySelector(s);
  // Relatório por produto: este período contra o anterior, na moeda escolhida.
  const agora = grupo(act, v => v.produto), dantes = grupo(ant, v => v.produto);
  const cmp = [...new Set([...Object.keys(agora), ...Object.keys(dantes)])].map(p => [p, agora[p] || 0, dantes[p] || 0]).sort((x, y) => y[1] - x[1]);
  const varia = (x, y) => !y ? 'novo' : `${x >= y ? '+' : ''}${Math.round((x - y) / y * 100)}%`;
  // Cada produto num cartão: agora (amarelo) contra antes (cinzento), na mesma escala.
  const teto = Math.max(1, ...cmp.flatMap(([, x, y]) => [x, y])), per = (i, f) => i.getTime() === f.getTime() ? i.toLocaleDateString('pt-PT') : `${i.toLocaleDateString('pt-PT')} a ${f.toLocaleDateString('pt-PT')}`;
  const linha = (r, v, k) => `<div class="cmp-l ${k}"><span>${r}</span><i><u style="width:${v / teto * 100}%"></u></i><b>${fmt(v)}</b></div>`;
  const cartao = (p, x, y) => `<article class="cmp-c"><header><h4>${esc(p)}</h4><em class="${!y ? 'novo' : x < y ? 'desce' : 'sobe'}">${!y ? 'Novo' : !x ? 'Sem vendas agora' : varia(x, y)}</em></header>${linha('Agora', x, 'ag')}${linha('Antes', y, 'an')}</article>`;
  (q('.vd') || view).insertAdjacentHTML('beforeend', `<details class="panel vd-nao" data-cmp open><summary>Comparar produtos</summary>${cmp.length ? `<p class="cmp-p"><span><i class="ag"></i>Agora: ${per(a, b)}</span><span><i class="an"></i>Antes: ${per(pa, pb)}</span></p>${cmp.map(c => cartao(...c)).join('')}<button class="btn ghost" type="button" data-csv>Descarregar (CSV)</button>` : '<p class="muted">Sem vendas nos dois períodos.</p>'}</details>`);
  const csv = q('[data-csv]');
  if (csv) csv.onclick = () => {
    const texto = [['Produto', 'Agora', 'Antes', 'Moeda'], ...cmp.map(([p, x, y]) => [p, x, y, moeda])].map(l => l.map(c => `"${String(c).replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`).join(';')).join('\n');
    const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(['\ufeff' + texto], { type: 'text/csv' })); l.download = `produtos-${iso(a)}-${iso(b)}.csv`; l.click(); URL.revokeObjectURL(l.href);
  };
  q('[data-t]').onchange = e => { tipo = e.target.value; de(); };
  q('[data-r]').onchange = e => { if (e.target.value) { ref = e.target.value; de(); } };
  q('[data-m]').onchange = e => { moeda = e.target.value; de(); };
  view.dataset.rel = `vendas-${tipo}-${iso(a)}-${moeda}`;
  const fim = ({ error }) => error ? toast(error.message, true) : de();
  q('[data-v]').onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); if (!d.email) delete d.email; fim(await sb.from('vendas_manuais').insert(d)); };
  view.querySelectorAll('[data-classe]').forEach(b => b.onclick = () => { window.vdClasse = b.dataset.classe; de(); });
  window.MetasProduto?.({ sb, view, esc, toast });
  view.querySelectorAll('[data-cp]').forEach(x => x.onclick = async () => {
    const i = Number(x.dataset.cp), v = act[i], base = o => [o.dia, o.canal, o.produto, o.valor, o.moeda].join('|');
    const chave = v.id ? 'm:' + v.id : base(v) + '|' + act.slice(i + 1).filter(o => !o.id && base(o) === base(v)).length;
    const r = await sb.rpc('comprovativo', { p_chave: chave });
    if (r.error) return toast('Falta correr database/fase-12-vendas.sql.', true);
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 900; c.height = 640;
    g.fillStyle = '#261814'; g.fillRect(0, 0, 900, 640); g.fillStyle = '#e7bd48'; g.font = 'bold 40px sans-serif'; g.fillText('Xirimbimbi', 60, 90); g.font = '26px sans-serif'; g.fillText('Comprovativo de venda n.º ' + r.data, 60, 140);
    g.fillStyle = '#fff'; [['Data', v.dia.split('-').reverse().join('/')], ['Produto ou serviço', String(v.produto).slice(0, 42)], ['Canal', CANAIS[v.canal] || v.canal], ['Quantidade', v.quantidade], ['Valor', new Intl.NumberFormat('pt-PT', { style: 'currency', currency: v.moeda }).format(v.valor)]].forEach(([k, t], n) => { g.fillText(k, 60, 220 + n * 66); g.fillText(String(t), 380, 220 + n * 66); });
    g.font = '20px sans-serif'; g.fillText('Documento sem valor de factura fiscal.', 60, 590);
    const l = document.createElement('a'); l.download = 'comprovativo-' + r.data + '.png'; l.href = c.toDataURL('image/png'); l.click();
  });
  view.querySelectorAll('[data-x]').forEach(x => x.onclick = async () => { if (x.dataset.ok) return fim(await sb.from('vendas_manuais').delete().eq('id', x.dataset.x)); x.dataset.ok = 1; x.textContent = 'Confirmar'; });
};
})();
