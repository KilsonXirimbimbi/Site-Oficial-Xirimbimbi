/* Visão geral: só vendas confirmadas. Encomendas pagas no site + vendas Hotmart. Hora de Luanda. */
window.Visao = function ({ sb, $, $$, esc, run }) {
  let dias = '30', prod = '', de = '', ate = '';
  const DIA = 864e5, chave = d => new Date(+new Date(d) + 36e5).toISOString().slice(0, 10);
  const num = n => new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 2 }).format(n);
  const todos = async f => { const out = []; for (let i = 0; ; i += 1000) { const r = await f().range(i, i + 999); if (r.error) throw r.error; out.push(...r.data); if (r.data.length < 1000) return out; } };
  async function ver() {
    const [ord, fin, cont, prods] = await Promise.all([
      todos(() => sb.from('orders').select('id,contact_id,product_id,amount_kz,status,payment_status,payment_confirmed_at,created_at').order('id')),
      todos(() => sb.from('financial_transactions').select('*').eq('provider', 'hotmart').order('id')),
      todos(() => sb.from('contacts').select('id,created_at').order('id')),
      todos(() => sb.from('products').select('id,name').order('id'))]);
    const anuladas = new Set(fin.filter(x => x.transaction_type !== 'sale').map(x => x.external_reference));
    const vendas = ord.filter(o => o.payment_confirmed_at && o.payment_status === 'pago' && o.status !== 'cancelado').map(o => ({ t: o.payment_confirmed_at, p: o.product_id, v: +o.amount_kz || 0, m: 'AOA', c: o.contact_id, semValor: o.amount_kz == null }))
      .concat(fin.filter(x => x.transaction_type === 'sale' && !anuladas.has(x.external_reference)).map(x => ({ t: x.occurred_at, p: x.product_id, v: +x.amount, m: x.currency, c: x.user_id || x.external_reference })));
    const hoje = chave(Date.now()), fimD = dias === 'x' && ate ? ate : hoje;
    const iniD = dias === 'x' ? de || hoje : dias === 'mes' ? hoje.slice(0, 8) + '01' : dias === 'ano' ? hoje.slice(0, 4) + '-01-01' : chave(Date.now() - (dias - 1) * DIA);
    const ini = +new Date(iniD + 'T00:00:00+01:00'), fim = +new Date(fimD + 'T00:00:00+01:00') + DIA, dur = fim - ini;
    const entre = (l, campo, a, b) => l.filter(x => +new Date(x[campo]) >= a && +new Date(x[campo]) < b);
    const vp = vendas.filter(x => !prod || x.p === prod);
    const medir = (a, b) => {
      const v = entre(vp, 't', a, b), l = entre(cont, 'created_at', a, b), ids = new Set(l.map(x => x.id));
      const rec = {}; v.forEach(x => rec[x.m] = (rec[x.m] || 0) + x.v);
      return { v, n: v.length, rec, comp: new Set(v.map(x => x.c)).size, leads: l.length, conv: l.length && !prod ? new Set(v.filter(x => ids.has(x.c)).map(x => x.c)).size / l.length * 100 : null };
    };
    const A = medir(ini, fim), B = medir(ini - dur, ini);
    const var_ = (a, b) => b ? `${a >= b ? '+' : ''}${num((a - b) / b * 100)}% face ao período anterior` : 'sem base de comparação';
    const moedas = [...new Set([...Object.keys(A.rec), ...Object.keys(B.rec)])];
    const cartao = (t, v, s = '') => `<div class="card"><b>${v}</b><span>${t}</span><small class="muted">${s}</small></div>`;
    const barras = (t, pares) => { const max = Math.max(1, ...pares.map(p => p[1])); return `<div class="panel"><h3>${t}</h3>${pares.length ? pares.map(([k, v]) => `<div style="display:grid;grid-template-columns:minmax(80px,180px) 1fr auto;gap:8px;align-items:center;margin:4px 0"><small>${esc(k)}</small><span style="height:12px;border-radius:6px;background:#e0a800;width:${v / max * 100}%"></span><small>${num(v)}</small></div>`).join('') : '<p class="muted">Sem dados neste período.</p>'}</div>`; };
    const porDia = {}; A.v.forEach(x => { const k = dur > 92 * DIA ? chave(x.t).slice(0, 7) : chave(x.t); porDia[k] = (porDia[k] || 0) + 1; });
    const nome = id => prods.find(p => p.id === id)?.name || 'Sem produto identificado';
    const porProd = {}; A.v.forEach(x => porProd[nome(x.p)] = (porProd[nome(x.p)] || 0) + 1);
    const notas = ['Aqui não entram as vendas registadas à mão. O total completo está no separador Vendas.'];
    if (A.n + B.n < 5) notas.push('Ainda há poucas vendas para tirar conclusões.');
    else notas.push(A.n >= B.n ? `As vendas passaram de ${B.n} para ${A.n}.` : `As vendas caíram de ${B.n} para ${A.n}: vale rever o follow-up.`);
    if (!prod && A.leads > B.leads && A.n <= B.n) notas.push('Entraram mais contactos, mas as vendas não acompanharam.');
    const pend = ord.filter(o => o.status === 'a_aguardar_pagamento' && (!prod || o.product_id === prod)).length;
    if (pend) notas.push(`Há ${pend} encomenda(s) a aguardar pagamento.`);
    const semValor = A.v.filter(x => x.semValor).length; if (semValor) notas.push(`${semValor} venda(s) sem valor registado: a receita está incompleta.`);
    $('#view').innerHTML = `<h2>Visão geral</h2><p class="row"><select id="vp">${[['1', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['mes', 'Este mês'], ['ano', 'Este ano'], ['x', 'Personalizado']].map(([k, t]) => `<option value="${k}" ${k === dias ? 'selected' : ''}>${t}</option>`).join('')}</select><select id="vq"><option value="">Todos os produtos</option>${prods.map(p => `<option value="${p.id}" ${p.id === prod ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>${dias === 'x' ? `<input type="date" id="vd" value="${iniD}"><input type="date" id="va" value="${fimD}">` : ''}</p>
      <div class="cards">${cartao('Vendas confirmadas', A.n, var_(A.n, B.n))}${moedas.map(m => cartao('Receita ' + esc(m), num(A.rec[m] || 0), var_(A.rec[m] || 0, B.rec[m] || 0))).join('')}${cartao('Compradores', A.comp, var_(A.comp, B.comp))}${cartao('Novos contactos', A.leads, prod ? 'todos os produtos' : var_(A.leads, B.leads))}${A.conv === null ? '' : cartao('Conversão dos novos contactos', num(A.conv) + '%', 'só compras no site')}</div>
      ${barras('Vendas ao longo do tempo', Object.entries(porDia).sort())}${barras('Vendas por produto', Object.entries(porProd).sort((a, b) => b[1] - a[1]))}<div class="panel"><h3>O que se passa</h3>${notas.map(n => `<p>${n}</p>`).join('')}</div>`;
    $('#vp').onchange = e => { dias = e.target.value; run(ver); }; $('#vq').onchange = e => { prod = e.target.value; run(ver); };
    $$('#vd,#va').forEach(i => i.onchange = () => { de = $('#vd').value; ate = $('#va').value; run(ver); });
  }
  return ver;
};
