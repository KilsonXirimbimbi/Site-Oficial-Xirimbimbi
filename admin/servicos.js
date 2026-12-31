/* Serviços: propostas e projectos de Design e Direcção criativa. */
window.Servicos = async function servicos(vista, A, area = '') {
  const { sb, esc, toast, abrirContacto } = A;
  const FASES = [['proposta', 'Proposta'], ['aceite', 'Aceite'], ['execucao', 'Em execução'], ['entregue', 'Entregue'], ['cancelado', 'Cancelado']], AREAS = [['design', 'Design'], ['criativa', 'Direcção criativa']];
  const [s, c] = await Promise.all([sb.from('contacto_servicos').select('*,contacts(name,email)').order('criado', { ascending: false }).limit(1000), sb.from('contacts').select('id,name,email').order('name').limit(2000)]);
  if (s.error) return void (vista.innerHTML = '<h2>Projectos</h2><div class="panel warn">Falta correr database/fase-75-ronda.sql no Supabase.</div>');
  const todos = (s.data || []).filter(x => x.tipo !== 'produto' && (!area || x.area === area));
  const hoje = new Date().toISOString().slice(0, 10), atrasado = x => x.prazo && x.prazo < hoje && !['entregue', 'cancelado'].includes(x.fase);
  const dinheiro = f => { const t = {}; todos.filter(x => !['proposta', 'cancelado'].includes(x.fase || 'proposta')).forEach(x => { t[x.moeda] = (t[x.moeda] || 0) + f(x); }); return Object.entries(t).map(([m, v]) => `${v.toLocaleString('pt-PT')} ${m}`).join(' · ') || '0'; };
  const opcoes = (l, v) => l.map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('');
  vista.innerHTML = `<h2>Propostas e projectos</h2><div class="bar chips">${[['', 'Todos'], ...AREAS].map(([k, n]) => `<button type="button" class="btn${k === area ? '' : ' ghost'}" data-a="${k}">${n}</button>`).join('')}<button type="button" class="btn" data-novo>+ Novo</button></div>
    <div class="hj-cartoes">${[['Propostas', todos.filter(x => (x.fase || 'proposta') === 'proposta').length], ['Em curso', todos.filter(x => ['aceite', 'execucao'].includes(x.fase)).length], ['Atrasados', todos.filter(atrasado).length]].map(([n, v]) => `<div class="panel"><b style="font-size:1.6rem">${v}</b><br>${n}</div>`).join('')}</div>
    <p>Facturado: <b>${dinheiro(x => Number(x.valor))}</b> · Por receber: <b>${dinheiro(x => Math.max(0, x.valor - x.pago))}</b></p>
    <form class="panel" hidden><input type="hidden" name="id"><div class="grid2"><label>Cliente<select name="contact_id" required><option value="">Escolhe</option>${(c.data || []).map(x => `<option value="${esc(x.id)}">${esc(x.name || x.email)}</option>`).join('')}</select></label><label>Serviço<select name="area">${opcoes(AREAS, area || 'design')}</select></label><label>Projecto<input name="nome" required></label><label>Fase<select name="fase">${opcoes(FASES)}</select></label><label>Prazo<input name="prazo" type="date"></label><label>Valor<input name="valor" type="number" min="0" step="0.01" value="0"></label><label>Já pago<input name="pago" type="number" min="0" step="0.01" value="0"></label><label>Moeda<select name="moeda">${opcoes([['AOA', 'AOA'], ['USD', 'USD'], ['BRL', 'BRL']])}</select></label></div><button class="btn">Guardar</button> <button type="button" class="btn ghost" data-ficha hidden>Ver ficha do cliente</button></form>
    ${todos.map(x => `<div class="hj-linha"><button type="button" data-id="${esc(x.id)}"><b>${esc(x.nome)}</b><small>${esc(x.contacts?.name || x.contacts?.email || '')} · ${(FASES.find(f => f[0] === (x.fase || 'proposta')) || ['', ''])[1]}${x.prazo ? ' · ' + esc(x.prazo) : ''}${atrasado(x) ? ' · atrasado' : ''} · ${esc(x.pago)} de ${esc(x.valor)} ${esc(x.moeda)}</small></button></div>`).join('') || '<p class="muted">Ainda não há projectos.</p>'}`;
  const f = vista.querySelector('form'), ficha = f.querySelector('[data-ficha]');
  vista.querySelectorAll('[data-a]').forEach(b => b.onclick = () => servicos(vista, A, b.dataset.a));
  vista.querySelector('[data-novo]').onclick = () => { f.reset(); f.elements.id.value = ''; ficha.hidden = true; f.hidden = false; };
  vista.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { const x = todos.find(y => y.id === b.dataset.id); ['id', 'contact_id', 'area', 'nome', 'fase', 'prazo', 'valor', 'pago', 'moeda'].forEach(k => { f.elements[k].value = x[k] ?? (k === 'area' ? 'design' : k === 'fase' ? 'proposta' : ''); }); ficha.hidden = false; ficha.onclick = () => abrirContacto(x.contact_id); f.hidden = false; f.scrollIntoView({ block: 'nearest' }); });
  f.onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)), id = d.id; delete d.id;
    d.valor = Number(d.valor || 0); d.pago = Number(d.pago || 0); d.prazo = d.prazo || null; d.tipo = 'servico';
    d.estado = d.fase === 'cancelado' ? 'cancelado' : d.fase === 'entregue' ? 'entregue' : d.valor && d.pago >= d.valor ? 'pago' : d.pago > 0 ? 'parcial' : 'proposta';
    const r = await (id ? sb.from('contacto_servicos').update(d).eq('id', id) : sb.from('contacto_servicos').insert(d));
    if (r.error) return toast('Não foi possível guardar.', true); toast('Guardado.'); servicos(vista, A, area);
  };
};
