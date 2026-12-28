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
// Metas do mês na Visão geral, uma barra por moeda.
window.VendasResumo = async (sb, view) => {
  const h = new Date(), de = iso(new Date(h.getFullYear(), h.getMonth(), 1));
  const [v, m] = await Promise.all([sb.rpc('vendas', { p_de: de, p_ate: iso(h) }), sb.from('metas').select('*').eq('mes', de).eq('canal', 'total')]);
  if (v.error) return;
  const caixa = document.createElement('div'); caixa.className = 'panel'; const t = document.createElement('h3'); t.textContent = 'Vendas e metas deste mês'; caixa.append(t);
  ['AOA', 'USD', 'BRL'].forEach(k => { const total = v.data.filter(x => x.moeda === k).reduce((s, x) => s + Number(x.valor), 0), meta = Number((m.data || []).find(x => x.moeda === k)?.valor || 0), f = n => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: k }).format(n);
    const p = document.createElement('p'); p.textContent = f(total) + (meta ? ' de ' + f(meta) + ' (' + Math.round(total / meta * 100) + '%)' : ' (sem meta)'); caixa.append(p);
    if (meta) { const b = document.createElement('progress'); b.max = meta; b.value = total; b.style.width = '100%'; caixa.append(b); } });
  view.prepend(caixa);
};
window.Vendas = async ({ sb, esc, toast }) => {
  const view = document.getElementById('view');
  const [a, b] = intervalo(tipo, ref), [pa, pb] = intervalo(tipo, ref, 1), mes = iso(new Date(a.getFullYear(), a.getMonth(), 1));
  const todas = [];
  for (let i = 0; ; i += 1000) { const { data, error } = await sb.rpc('vendas', { p_de: iso(pa), p_ate: iso(b) }).range(i, i + 999); if (error) return view.innerHTML = `<h2>Vendas</h2><p>Não foi possível carregar. Confirma que correste o ficheiro v91 no Supabase. (${esc(error.message)})</p>`; todas.push(...data); if (data.length < 1000) break; }
  const metas = (await sb.from('metas').select('*').eq('moeda', moeda).gte('mes', tipo === 'ano' ? iso(a) : mes).lte('mes', tipo === 'ano' ? iso(b) : mes)).data || [];
  const moedas = [...new Set(['AOA', 'USD', 'EUR', 'BRL', ...todas.map(v => v.moeda)])];
  const nesta = todas.filter(v => v.moeda === moeda), act = nesta.filter(v => v.dia >= iso(a)), ant = nesta.filter(v => v.dia <= iso(pb));
  const soma = l => l.reduce((s, v) => s + Number(v.valor), 0), unid = l => l.reduce((s, v) => s + v.quantidade, 0);
  const fmt = n => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: moeda, maximumFractionDigits: 0 }).format(n);
  const total = soma(act), antes = soma(ant), meta = soma(metas.filter(m => m.canal === 'total')) || soma(metas);
  // Ritmo: quanto da meta já devia estar feito nesta altura do período.
  const passado = Math.min(1, Math.max(0, (Date.now() - a) / (+b + 864e5 - a))), temMeta = meta && (tipo === 'mes' || tipo === 'ano');
  const ritmo = temMeta && passado ? total / (meta * passado) : null;
  const [juizo, cor] = ritmo !== null ? (total >= meta ? ['Meta cumprida.', 'bom'] : ritmo >= 1 ? ['No bom caminho para a meta.', 'bom'] : ritmo >= .7 ? ['Um pouco atrasado em relação à meta.', 'medio'] : ['Muito abaixo do ritmo da meta.', 'mau'])
    : !total && !antes ? ['Sem vendas neste período.', 'medio'] : total >= antes ? ['A subir em relação ao período anterior.', 'bom'] : ['A descer em relação ao período anterior.', 'mau'];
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
  if (ritmo !== null && total < meta) dicas.push(`Faltam ${fmt(meta - total)} para a meta.`);
  if (!dicas.length) dicas.push('Ainda não há variações que justifiquem uma sugestão. Regista todas as vendas para comparar.');
  const contactos = (await sb.from('contacts').select('status').limit(1000)).data || [], estados = contactos.reduce((o, c) => (o[c.status] = (o[c.status] || 0) + 1, o), {}), maior = Math.max(1, ...Object.values(estados));
  const nomes = { dia: 'Diário', semana: 'Semanal', mes: 'Mensal', ano: 'Anual' };
  const opc = (o, s) => Object.entries(o).map(([k, v]) => `<option value="${k}"${k === s ? ' selected' : ''}>${v}</option>`).join('');
  const moedasO = Object.fromEntries(moedas.map(m => [m, m]));
  view.innerHTML = `<div class="vd"><h2>Vendas</h2>
  <div class="bar vd-nao"><select data-t>${opc(nomes, tipo)}</select><input type="date" data-r value="${ref}"><select data-m>${opc(moedasO, moeda)}</select></div>
  <p><b>Relatório ${nomes[tipo].toLowerCase()}</b>, ${a.toLocaleDateString('pt-PT')} a ${b.toLocaleDateString('pt-PT')}, valores em ${moeda}</p>
  <p class="vd-j ${cor}">${juizo}</p>
  <div class="vd-k">${[['Total vendido', fmt(total)], ['Período anterior', fmt(antes)], ['Variação', antes ? Math.round((total / antes - 1) * 100) + '%' : 'sem base'], ['Unidades', unid(act)], ['Média por venda', fmt(act.length ? total / act.length : 0)], ['Meta', temMeta ? `${fmt(meta)} (${Math.round(total / meta * 100)}%)` : 'por definir']].map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
  ${temMeta ? `<progress max="${meta}" value="${total}"></progress>` : ''}
  <section><h3>Evolução (cinzento: anterior; amarelo: actual)</h3>${graf}</section>
  <section><h3>Sugestões</h3><ul>${dicas.map(d => `<li>${esc(d)}</li>`).join('')}</ul></section>
  <section><h3>Contactos por estado (todos)</h3>${Object.entries(estados).map(([k, n]) => `<div class="vd-b"><span>${esc(k)}</span><i style="width:${n / maior * 100}%"></i><b>${n}</b></div>`).join('') || '<p>Sem contactos.</p>'}</section>
  <section><h3>Por canal</h3>${barras(grupo(act, v => CANAIS[v.canal]))}</section>
  <section><h3>Por produto ou serviço</h3>${barras(grupo(act, v => v.produto))}</section>
  ${metas.filter(m => m.canal !== 'total').length ? `<section><h3>Metas por canal</h3>${metas.filter(m => m.canal !== 'total').map(m => `<p>${CANAIS[m.canal] || esc(m.canal)}: ${fmt(soma(act.filter(v => v.canal === m.canal && v.dia.startsWith(m.mes.slice(0, 7)))))} de ${fmt(m.valor)} (${m.mes.slice(0, 7)})</p>`).join('')}</section>` : ''}
  <section><h3>Vendas do período</h3><table><thead><tr><th>Data</th><th>Canal</th><th>Produto</th><th>Qtd.</th><th>Valor</th><th class="vd-nao"></th></tr></thead><tbody>${act.map(v => `<tr><td>${v.dia.split('-').reverse().join('/')}</td><td>${CANAIS[v.canal]}</td><td>${esc(v.produto)}</td><td>${v.quantidade}</td><td>${fmt(v.valor)}</td><td class="vd-nao"><button class="btn ghost" data-cp="${act.indexOf(v)}">Comprovativo</button> ${v.id ? `<button class="btn ghost" data-x="${v.id}">Apagar</button>` : ''}</td></tr>`).join('')}</tbody></table></section>
  <details class="panel vd-nao"><summary>Registar venda (Amazon, serviços ou outra)</summary><form data-v><label>Data<input type="date" name="dia" value="${iso(new Date())}" required></label><label>Canal<select name="canal">${opc(CANAIS, 'amazon')}</select></label><label>Produto ou serviço<input name="produto" required></label><label>Quantidade<input type="number" name="quantidade" min="1" value="1" required></label><label>Valor total<input type="number" name="valor" min="0" step="0.01" required></label><label>Moeda<select name="moeda">${opc(moedasO, moeda)}</select></label><button class="btn">Guardar venda</button></form><p class="muted small">Hotmart e encomendas pagas de Angola entram sozinhas. Não as registes outra vez.</p></details>
  <details class="panel vd-nao"><summary>Definir meta mensal</summary><form data-g><label>Mês<input type="month" name="mes" value="${mes.slice(0, 7)}" required></label><label>Canal<select name="canal">${opc({ total: 'Total', ...CANAIS }, 'total')}</select></label><label>Valor em ${moeda}<input type="number" name="valor" min="1" required></label><button class="btn">Guardar meta</button></form></details></div>`;
  const de = () => window.Vendas({ sb, esc, toast }), q = s => view.querySelector(s);
  q('[data-t]').onchange = e => { tipo = e.target.value; de(); };
  q('[data-r]').onchange = e => { if (e.target.value) { ref = e.target.value; de(); } };
  q('[data-m]').onchange = e => { moeda = e.target.value; de(); };
  view.dataset.rel = `vendas-${tipo}-${iso(a)}-${moeda}`;
  const fim = ({ error }) => error ? toast(error.message, true) : de();
  q('[data-v]').onsubmit = async e => { e.preventDefault(); fim(await sb.from('vendas_manuais').insert(Object.fromEntries(new FormData(e.target)))); };
  q('[data-g]').onsubmit = async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); fim(await sb.from('metas').upsert({ ...d, mes: d.mes + '-01', moeda })); };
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
