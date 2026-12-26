/* Agenda em Dia, Semana e Mês. Dados: tabela agendamentos; Google (se ligado) aparece junto. Hora de Luanda (UTC+1). */
window.Agenda = function ({ sb, $, $$, esc, openModal, toast, run, chamar, remarcarGoogle }) {
  let modo = 'mes', ref = local(new Date()), itens = [];
  function local(d) { return new Date(+new Date(d) + 36e5); } // ler sempre com getUTC*
  const dia = d => d.toISOString().slice(0, 10), hora = d => local(d).toISOString().slice(11, 16);
  const mais = (d, n) => new Date(+d + n * 864e5);
  const fmt = (d, o) => d.toLocaleDateString('pt-PT', { timeZone: 'UTC', ...o });
  const COR = { pendente: '#b8860b', confirmado: '#2e6b3a', cancelado: '#a02a20', google: '#6b4a2b' };

  function intervalo() {
    const d = new Date(dia(ref) + 'T00:00:00Z'), seg = x => mais(x, -((x.getUTCDay() + 6) % 7));
    if (modo === 'dia') return [d, 1];
    if (modo === 'semana') return [seg(d), 7];
    return [seg(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))), 42];
  }
  const botao = x => `<button type="button" data-i="${itens.indexOf(x)}" style="display:block;width:100%;text-align:left;margin:2px 0;padding:3px 5px;border:0;border-left:4px solid ${COR[x.estado]};background:rgba(128,100,60,.12);color:inherit;font:inherit;font-size:12px;cursor:pointer;${x.estado === 'cancelado' ? 'text-decoration:line-through' : ''}">${hora(x.inicio)} ${esc(x.nome || x.assunto)} <small>(${x.estado})</small></button>`;

  async function ver() {
    const [de, n] = intervalo(), a = new Date(+de - 36e5).toISOString(), b = new Date(+mais(de, n) - 36e5).toISOString();
    $('#view').innerHTML = '<h2>Agenda</h2><p class="muted">A carregar…</p>';
    const r = await sb.from('agendamentos').select('*').lt('inicio', b).gte('fim', a).order('inicio').limit(1000);
    if (r.error) { $('#view').innerHTML = `<h2>Agenda</h2><div class="panel warn">Corre database/v72.sql no Supabase. (${esc(r.error.message)})</div>`; return; }
    const g = await chamar('/api/canais/agenda', { accao: 'listar', de: a, ate: b }).catch(() => ({ ok: false }));
    itens = r.data.concat(g.ok ? g.j.eventos.filter(e => !r.data.some(x => x.google_id === e.id) && e.inicio >= a && new Date(e.inicio) < new Date(b)).map(e => ({ assunto: e.titulo, inicio: e.inicio, fim: e.fim, estado: 'google', g: e })) : [])
      .sort((x, y) => new Date(x.inicio) - new Date(y.inicio));
    const dias = Array.from({ length: n }, (_, i) => mais(de, i)), doDia = d => itens.filter(x => dia(local(x.inicio)) === dia(d));
    const titulo = modo === 'mes' ? fmt(ref, { month: 'long', year: 'numeric' }) : modo === 'dia' ? fmt(de, { dateStyle: 'full' }) : `${fmt(de, { day: 'numeric', month: 'short' })} a ${fmt(mais(de, 6), { day: 'numeric', month: 'short', year: 'numeric' })}`;
    const celula = d => `<div data-c="${dia(d)}" style="cursor:pointer;min-width:0;border:1px solid rgba(128,100,60,.25);padding:4px;min-height:${modo === 'mes' ? 84 : 140}px;${modo === 'mes' && d.getUTCMonth() !== ref.getUTCMonth() ? 'opacity:.45' : ''}"><button type="button" data-d="${dia(d)}" style="border:0;background:none;color:inherit;cursor:pointer;font-weight:${dia(d) === dia(local(new Date())) ? 800 : 400}">${fmt(d, modo === 'mes' ? { day: 'numeric' } : { weekday: 'short', day: 'numeric' })}</button>${doDia(d).map(botao).join('')}</div>`;
    $('#view').innerHTML = `<div class="ag-barra"><h2>Agenda</h2><button class="btn" data-novo>+ Novo agendamento</button></div>
      <div class="ag-barra"><div class="ag-grupo"><button data-n="-1" aria-label="Anterior">‹</button><button data-n="0">Hoje</button><button data-n="1" aria-label="Seguinte">›</button></div><b class="ag-titulo">${titulo}</b><div class="ag-grupo">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([k, t]) => `<button data-m="${k}" aria-pressed="${k === modo}">${t}</button>`).join('')}</div></div>` +
      (modo === 'dia' ? `<div class="panel" data-c="${dia(de)}" style="min-height:240px;cursor:pointer">${doDia(de).map(x => botao(x) + `<small class="muted">até ${hora(x.fim)} · ${esc(x.assunto)}</small>`).join('') || 'Sem compromissos neste dia.'}</div>`
        : `<div style="overflow-x:auto"><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));min-width:640px">${dias.map(celula).join('')}</div></div>`);
    $$('[data-c]').forEach(x => x.onclick = e => { if (!e.target.closest('button')) form({ dia: x.dataset.c }); });
    if (!g.ok) $('#view').insertAdjacentHTML('beforeend', `<div class="panel warn">A agenda Google não está a aparecer: ${esc(g.j?.erro || 'sem ligação')}</div>`);
    $$('[data-novo]').forEach(x => x.onclick = () => form({ dia: dia(ref) }));
    $$('[data-m]').forEach(x => x.onclick = () => { modo = x.dataset.m; run(ver); });
    $$('[data-d]').forEach(x => x.onclick = () => { ref = new Date(x.dataset.d + 'T00:00:00Z'); modo = 'dia'; run(ver); });
    $$('[data-i]').forEach(x => x.onclick = () => abrir(itens[x.dataset.i]));
    $$('[data-n]').forEach(x => x.onclick = () => {
      const s = +x.dataset.n;
      ref = !s ? local(new Date()) : modo === 'mes' ? new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + s, 1)) : mais(ref, s * (modo === 'dia' ? 1 : 7));
      run(ver);
    });
  }

  function abrir(x) {
    if (!x.g) return form(x);
    openModal(`<h2>${esc(x.assunto)}</h2><p>${fmt(local(x.inicio), { dateStyle: 'full' })}, ${hora(x.inicio)} (Google Agenda)</p><button class="btn" id="g-re">Reagendar</button> <button class="btn" id="g-ca">Cancelar compromisso</button>`);
    $('#g-re').onclick = () => remarcarGoogle(x.g);
    $('#g-ca').onclick = () => run(async () => { if (!confirm('Cancelar e avisar os convidados?')) return; const r = await chamar('/api/canais/agenda', { accao: 'cancelar', id: x.g.id }); if (!r.ok) return toast(r.j.erro, true); $('#modal').hidden = true; await ver(); });
  }

  // c: registo existente (tem inicio) ou dados de partida (nome, email, tel, dia).
  function form(c = {}) {
    const ed = !!c.inicio, min = ed ? Math.round((new Date(c.fim) - new Date(c.inicio)) / 6e4) : 30;
    const campo = (t, n, v, extra = '') => `<label>${t}<input name="${n}" value="${esc(v || '')}" ${extra}></label>`;
    openModal(`<h2>${ed ? 'Agendamento' : 'Novo agendamento'}</h2><form id="ag-f">${campo('Nome', 'nome', c.nome, 'required')}${campo('Contacto ou e-mail', 'contacto', c.contacto || c.email || c.tel)}${campo('Assunto', 'assunto', c.assunto, 'required')}
      <div class="grid2">${campo('Data', 'dia', ed ? dia(local(c.inicio)) : c.dia || dia(local(new Date())), 'type="date" required')}${campo('Hora de início', 'hora', ed ? hora(c.inicio) : '10:00', 'type="time" required')}</div>${campo('Duração (minutos)', 'min', min, 'type="number" min="5" max="1440" required')}
      <label>Estado<select name="estado">${['pendente', 'confirmado', 'cancelado'].map(e => `<option ${e === c.estado ? 'selected' : ''}>${e}</option>`).join('')}</select></label><label>Observações<textarea name="notas" rows="3">${esc(c.notas || '')}</textarea></label><button class="btn" type="submit">Guardar</button></form>`);
    $('#ag-f').onsubmit = e => { e.preventDefault(); run(async () => {
      const v = Object.fromEntries(new FormData(e.target)), ini = new Date(`${v.dia}T${v.hora}:00+01:00`), fim = new Date(+ini + v.min * 6e4);
      if (v.estado !== 'cancelado') {
        let s = sb.from('agendamentos').select('nome').neq('estado', 'cancelado').lt('inicio', fim.toISOString()).gt('fim', ini.toISOString()).limit(1);
        if (ed) s = s.neq('id', c.id);
        const k = await s; if (k.error) throw k.error;
        if (k.data.length && !confirm(`Já tens ${k.data[0].nome} a essa hora. Guardar na mesma?`)) return;
      }
      const linha = { nome: v.nome, contacto: v.contacto, assunto: v.assunto, inicio: ini.toISOString(), fim: fim.toISOString(), estado: v.estado, notas: v.notas };
      const aviso = await gravar(linha, ed ? c : null);
      $('#modal').hidden = true; toast(aviso || 'Guardado.', !!aviso); ref = local(ini); await ver();
    }); };
  }
  // Grava na base e replica no Google. A base é a fonte: se o Google falhar, o compromisso fica.
  async function gravar(linha, antes, email) {
    const r = await (antes ? sb.from('agendamentos').update(linha).eq('id', antes.id) : sb.from('agendamentos').insert(linha)).select().single();
    if (r.error) throw r.error;
    const n = r.data, gid = n.google_id;
    if (n.estado === 'cancelado' && !gid) return '';
    const corpo = n.estado === 'cancelado' ? { accao: 'cancelar', id: gid } : { id: gid, titulo: `${n.assunto}: ${n.nome}`, inicio: n.inicio, minutos: Math.round((new Date(n.fim) - new Date(n.inicio)) / 6e4), email: email || n.contacto, descricao: n.notas, forcar: true };
    const g = await chamar('/api/canais/agenda', corpo).catch(e => ({ ok: false, j: { erro: e.message } }));
    if (!g.ok) return 'Guardado no painel, mas não no Google: ' + (g.j.erro || 'erro');
    const novo = n.estado === 'cancelado' ? null : g.j.id || gid;
    if (novo !== gid) { const u = await sb.from('agendamentos').update({ google_id: novo }).eq('id', n.id); if (u.error) return 'Guardado, mas corre database/v76.sql.'; }
    return '';
  }
  async function abrirId(id) { const r = await sb.from('agendamentos').select('*').eq('id', id).single(); if (r.error) throw r.error; form(r.data); }
  return { ver, form, abrirId, gravar };
};
