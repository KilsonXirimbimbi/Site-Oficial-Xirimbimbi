// Uma meta em USD por produto, com o câmbio e a data usados.
window.MetasProduto = async ({ sb, view, esc, toast }) => {
  const caixa = document.createElement('details'); caixa.className = 'panel'; caixa.innerHTML = '<summary>Metas por produto (USD)</summary>'; view.append(caixa);
  const hoje = new Date().toISOString().slice(0, 10), m = await sb.from('metas_produto').select('*').order('produto');
  if (m.error) return caixa.insertAdjacentHTML('beforeend', '<p>Falta correr database/fase-21-parciais.sql no Supabase.</p>');
  const vendas = [];
  for (let i = 0; ; i += 1000) { const r = await sb.rpc('vendas', { p_de: '2020-01-01', p_ate: hoje }).range(i, i + 999); if (r.error) return toast(r.error.message, true); vendas.push(...r.data); if (r.data.length < 1000) break; }
  const n = v => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'USD' }).format(v);
  const linhas = m.data.map(x => {
    const minhas = vendas.filter(v => v.produto === x.produto), taxa = { USD: 1, AOA: x.aoa, BRL: x.brl };
    const feito = minhas.reduce((s, v) => s + (taxa[v.moeda] ? v.valor / taxa[v.moeda] : 0), 0), fora = minhas.filter(v => !taxa[v.moeda]).length;
    return `<p><b>${esc(x.produto)}</b>: ${n(feito)} de ${n(x.usd)} (${Math.round(feito / x.usd * 100)}%). Falta ${n(Math.max(0, x.usd - feito))}.<br><small>Câmbio de ${esc(x.data_cambio)}: 1 USD = ${x.aoa} AOA = ${x.brl} BRL${fora ? `. ${fora} venda(s) noutra moeda ficaram de fora` : ''}</small></p><progress max="${x.usd}" value="${feito}" style="width:100%"></progress>`;
  }).join('');
  const campo = (rot, nome, extra) => `<label>${rot}<input name="${nome}" ${extra} required></label>`, num = 'type="number" step="0.01" min="0.01"';
  caixa.insertAdjacentHTML('beforeend', `${linhas}<form>${campo('Produto', 'produto', 'list="mp-l"')}<datalist id="mp-l">${[...new Set(vendas.map(v => v.produto))].map(p => `<option value="${esc(p)}">`).join('')}</datalist>${campo('Meta em USD', 'usd', num)}${campo('Kwanzas por 1 USD', 'aoa', num)}${campo('Reais por 1 USD', 'brl', num)}${campo('Data do câmbio', 'data_cambio', `type="date" value="${hoje}"`)}<button class="btn">Guardar meta</button></form>`);
  caixa.querySelector('form').onsubmit = async e => { e.preventDefault(); const r = await sb.from('metas_produto').upsert(Object.fromEntries(new FormData(e.target))); if (r.error) return toast(r.error.message, true); caixa.remove(); window.MetasProduto({ sb, view, esc, toast }); };
};
