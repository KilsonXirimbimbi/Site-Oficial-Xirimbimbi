/* Agenda em Dia, Semana e Mês. Dados: tabela agendamentos; Google (se ligado) aparece junto. Hora de Luanda (UTC+1). */
window.Agenda = function ({ sb, $, $$, esc, openModal, toast, run, chamar, remarcarGoogle }) {
  let modo = 'mes', ref = local(new Date()), itens = [], tipos = null; // tipos fica null enquanto faltar o SQL fase-20
  async function lerTipos() { const r = await sb.from('agenda_tipos').select('*').order('nome'); tipos = r.error ? null : r.data; }
  const tipoDe = x => (tipos || []).find(t => t.id === x.tipo_id);
  // Cor do tipo, com texto claro ou escuro conforme o fundo.
  const tinta = x => { const t = tipoDe(x); if (!t || !/^#[0-9a-f]{6}$/i.test(t.cor)) return ''; const [r, g, b] = [1, 3, 5].map(i => parseInt(t.cor.slice(i, i + 2), 16)); return `--c:${t.cor};--t:${r * 299 + g * 587 + b * 114 > 140000 ? '#2a1800' : '#fff'};`; };
  function local(d) { return new Date(+new Date(d) + 36e5); } // ler sempre com getUTC*
  const dia = d => d.toISOString().slice(0, 10), hora = d => local(d).toISOString().slice(11, 16);
  const mais = (d, n) => new Date(+d + n * 864e5);
  const fmt = (d, o) => d.toLocaleDateString('pt-PT', { timeZone: 'UTC', ...o });
  const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'], H = 52; // H: altura de uma hora, em px
  if (window.innerWidth < 700) modo = 'dia';

  function intervalo() {
    const d = new Date(dia(ref) + 'T00:00:00Z'), seg = x => mais(x, -((x.getUTCDay() + 6) % 7));
    if (modo === 'dia') return [d, 1];
    if (modo === 'semana') return [seg(d), 7];
    return [seg(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))), 42];
  }
  const nomeDe = x => esc(x.nome || x.assunto);
  const chip = (x, cls = '') => `<button type="button" style="${tinta(x)}" class="ev ${x.estado} ${cls}" data-i="${itens.indexOf(x)}" title="${esc(x.assunto)} (${x.estado})"><time>${hora(x.inicio)}</time> ${nomeDe(x)}</button>`;
  const longo = x => new Date(x.fim) - new Date(x.inicio) >= 864e5;
  const doDia = d => { const i = +d - 36e5, f = i + 864e5; return itens.filter(x => +new Date(x.inicio) < f && (+new Date(x.fim) > i || +new Date(x.inicio) >= i)); };
  const num = d => `<button type="button" class="ag-num${dia(d) === dia(local(new Date())) ? ' hoje' : ''}" data-d="${dia(d)}">${d.getUTCDate()}</button>`;

  function mes(dias) {
    return `<div class="ag-mes">${DIAS.map(n => `<span class="ag-sem">${n}</span>`).join('')}${dias.map(d => { const l = doDia(d); return `<div class="ag-cel${d.getUTCMonth() !== ref.getUTCMonth() ? ' fora' : ''}" data-c="${dia(d)}">${num(d)}${l.slice(0, 3).map(x => chip(x)).join('')}${l.length > 3 ? `<button type="button" class="ag-mais" data-d="${dia(d)}">mais ${l.length - 3}</button>` : ''}</div>`; }).join('')}</div>`;
  }

  // Coluna de um dia: cada compromisso na sua hora; os sobrepostos ficam lado a lado.
  function coluna(d) {
    const zero = +d - 36e5, blocos = doDia(d).filter(x => !longo(x)).map(x => {
      const i = Math.max(0, (new Date(x.inicio) - zero) / 6e4), f = Math.min(1440, (new Date(x.fim) - zero) / 6e4);
      return { x, i, f: Math.max(f, i + 25) };
    });
    let grupo = [], fimGrupo = 0;
    const fechar = () => { const n = Math.max(...grupo.map(b => b.c)) + 1; grupo.forEach(b => b.n = n); grupo = []; };
    for (const b of blocos) {
      if (grupo.length && b.i >= fimGrupo) fechar();
      let c = 0; while (grupo.some(o => o.c === c && o.f > b.i)) c++;
      b.c = c; grupo.push(b); fimGrupo = Math.max(fimGrupo, b.f);
    }
    if (grupo.length) fechar();
    const agora = local(new Date()), linha = dia(d) === dia(agora) ? `<i class="ag-agora" style="top:${(agora.getUTCHours() + agora.getUTCMinutes() / 60) * H}px"></i>` : '';
    return `<div class="ag-col" data-c="${dia(d)}">${blocos.map(b => `<button type="button" class="ev bloco ${b.x.estado}" data-i="${itens.indexOf(b.x)}" title="${esc(b.x.assunto)} (${b.x.estado})" style="${tinta(b.x)}top:${b.i / 60 * H}px;height:${(b.f - b.i) / 60 * H - 2}px;left:${b.c / b.n * 100}%;width:calc(${100 / b.n}% - 3px)"><b>${nomeDe(b.x)}</b><time>${hora(b.x.inicio)} - ${hora(b.x.fim)}</time></button>`).join('')}${linha}</div>`;
  }

  function horas(dias) {
    const cols = `grid-template-columns:48px repeat(${dias.length},minmax(0,1fr))`;
    return `<div class="ag-horas${dias.length > 1 ? ' semana' : ''}"><div class="ag-cab" style="${cols}"><span></span>${dias.map(d => `<div><span class="ag-sem">${DIAS[(d.getUTCDay() + 6) % 7]}</span>${num(d)}${doDia(d).filter(longo).map(x => chip(x)).join('')}</div>`).join('')}</div>
      <div class="ag-rolo"><div class="ag-grelha" style="${cols};height:${24 * H}px"><div class="ag-eixo">${Array.from({ length: 23 }, (_, h) => `<span style="top:${(h + 1) * H}px">${String(h + 1).padStart(2, '0')}:00</span>`).join('')}</div>${dias.map(coluna).join('')}</div></div></div>`;
  }

  async function ver() {
    const [de, n] = intervalo(), a = new Date(+de - 36e5).toISOString(), b = new Date(+mais(de, n) - 36e5).toISOString();
    if (!$('.ag')) $('#view').innerHTML = '<p class="muted">A carregar…</p>';
    await lerTipos();
    const r = await sb.from('agendamentos').select('*').lt('inicio', b).gte('fim', a).order('inicio').limit(1000);
    if (r.error) { $('#view').innerHTML = `<h2>Agenda</h2><div class="panel warn">Corre database/v72.sql no Supabase. (${esc(r.error.message)})</div>`; return; }
    const g = await chamar('/api/canais/agenda', { accao: 'listar', de: a, ate: b }).catch(() => ({ ok: false }));
    itens = r.data.concat(g.ok ? g.j.eventos.filter(e => !r.data.some(x => x.google_id === e.id) && e.inicio >= a && new Date(e.inicio) < new Date(b)).map(e => ({ assunto: e.titulo, inicio: e.inicio, fim: e.fim, estado: 'google', g: e })) : [])
      .sort((x, y) => new Date(x.inicio) - new Date(y.inicio));
    const dias = Array.from({ length: n }, (_, i) => mais(de, i));
    const titulo = modo === 'dia' ? fmt(de, { day: 'numeric', month: 'long' }) : fmt(modo === 'mes' ? ref : mais(de, 3), { month: 'long', year: 'numeric' });
    $('#view').innerHTML = `<div class="ag"><div class="ag-barra"><button type="button" class="ag-hoje" data-n="0">Hoje</button><button type="button" class="ag-seta" data-n="-1" aria-label="Anterior">‹</button><button type="button" class="ag-seta" data-n="1" aria-label="Seguinte">›</button><h2 class="ag-titulo">${titulo}</h2>${tipos ? '<button type="button" class="ag-hoje" data-tipos>Tipos e cores</button>' : ''}<div class="ag-grupo">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([k, t]) => `<button type="button" data-m="${k}" aria-pressed="${k === modo}">${t}</button>`).join('')}</div></div>
      ${modo === 'mes' ? mes(dias) : horas(dias)}<button type="button" class="ag-novo" data-novo aria-label="Novo compromisso">+</button></div>`;
    if (!g.ok) $('.ag').insertAdjacentHTML('beforeend', `<p class="ag-aviso">Google Agenda sem ligação: ${esc(g.j?.erro || 'tenta de novo')}</p>`);
    $$('.ag [data-c]').forEach(x => x.onclick = e => {
      if (e.target.closest('button')) return;
      if (modo === 'mes') return form({ dia: x.dataset.c });
      const m = Math.min(1380, Math.floor((e.clientY - x.getBoundingClientRect().top) / H * 2) * 30);
      form({ dia: x.dataset.c, hora: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` });
    });
    if (tipos) $('.ag [data-tipos]').onclick = () => run(gerirTipos);
    $('.ag [data-novo]').onclick = () => form({ dia: dia(ref) });
    $$('.ag [data-m]').forEach(x => x.onclick = () => { modo = x.dataset.m; run(ver); });
    $$('.ag [data-d]').forEach(x => x.onclick = () => { ref = new Date(x.dataset.d + 'T00:00:00Z'); modo = 'dia'; run(ver); });
    $$('.ag [data-i]').forEach(x => x.onclick = () => abrir(itens[x.dataset.i]));
    const mudar = s => {
      ref = !s ? local(new Date()) : modo === 'mes' ? new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + s, 1)) : mais(ref, s * (modo === 'dia' ? 1 : 7));
      run(ver);
    };
    $$('.ag [data-n]').forEach(x => x.onclick = () => mudar(+x.dataset.n));
    const rolo = $('.ag-rolo');
    if (rolo) rolo.scrollTop = 7 * H - 12;
    let x0, y0; const area = $('.ag-mes') || rolo;
    area.ontouchstart = e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
    area.ontouchend = e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) mudar(dx < 0 ? 1 : -1); };
  }

  function abrir(x) {
    if (!x.g) return form(x);
    openModal(`<h2>${esc(x.assunto)}</h2><p>${fmt(local(x.inicio), { dateStyle: 'full' })}, ${hora(x.inicio)} (Google Agenda)</p><button class="btn" id="g-re">Reagendar</button> <button class="btn ghost" id="g-ca">Cancelar compromisso</button>`);
    $('#g-re').onclick = () => remarcarGoogle(x.g);
    $('#g-ca').onclick = () => run(async () => { if (!confirm('Cancelar e avisar os convidados?')) return; const r = await chamar('/api/canais/agenda', { accao: 'cancelar', id: x.g.id }); if (!r.ok) return toast(r.j.erro, true); $('#modal').hidden = true; await ver(); });
  }

  async function gerirTipos() {
    await lerTipos();
    const linha = t => `<form class="ag-tipo" data-id="${t.id || ''}"><input type="color" name="cor" value="${esc(t.cor || '#e7bd48')}" aria-label="Cor"><input name="nome" value="${esc(t.nome || '')}" placeholder="Novo tipo" aria-label="Nome do tipo" required><button class="btn" type="submit">${t.id ? 'Guardar' : 'Criar'}</button>${t.id ? '<button class="btn ghost" type="button" data-apagar aria-label="Apagar">×</button>' : ''}</form>`;
    openModal(`<h2>Tipos e cores</h2>${(tipos || []).map(linha).join('')}${linha({})}`);
    const feito = async r => { if (r.error) throw r.error; await ver(); await gerirTipos(); };
    $$('.ag-tipo').forEach(f => {
      f.onsubmit = e => { e.preventDefault(); run(async () => { const v = Object.fromEntries(new FormData(f)), t = sb.from('agenda_tipos'); await feito(await (f.dataset.id ? t.update(v).eq('id', f.dataset.id) : t.insert(v))); }); };
      const x = f.querySelector('[data-apagar]');
      if (x) x.onclick = () => run(async () => { if (confirm('Apagar este tipo? Os compromissos ficam sem tipo.')) await feito(await sb.from('agenda_tipos').delete().eq('id', f.dataset.id)); });
    });
  }

  // c: registo existente (tem inicio) ou dados de partida (nome, email, tel, dia, hora).
  function form(c = {}) {
    const ed = !!c.inicio, h0 = ed ? hora(c.inicio) : c.hora || '10:00';
    const h1 = ed ? hora(c.fim) : new Date(Date.parse(`2000-01-01T${h0}Z`) + 18e5).toISOString().slice(11, 16);
    const campo = (rot, n, v, extra = '') => `<input name="${n}" value="${esc(v || '')}" placeholder="${rot}" aria-label="${rot}" ${extra}>`;
    openModal(`<form id="ag-f" class="ag-f">${campo('Assunto', 'assunto', c.assunto, 'required class="ag-assunto"')}
      ${campo('Data', 'dia', ed ? dia(local(c.inicio)) : c.dia || dia(local(new Date())), 'type="date" required')}
      <div class="ag-par">${campo('Início', 'hora', h0, 'type="time" required')}${campo('Fim', 'ate', h1, 'type="time" required')}</div>
      ${campo('Com quem', 'nome', c.nome, 'required')}${campo('Telefone ou e-mail', 'contacto', c.contacto || c.email || c.tel)}
      ${tipos && tipos.length ? `<div class="ag-estado ag-tipos"><label><input type="radio" name="tipo_id" value="" ${tipoDe(c) ? '' : 'checked'}><span>Sem tipo</span></label>${tipos.map(t => `<label><input type="radio" name="tipo_id" value="${t.id}" ${t.id === c.tipo_id ? 'checked' : ''}><span><i style="background:${esc(t.cor)}"></i>${esc(t.nome)}</span></label>`).join('')}</div>` : ''}
      <div class="ag-estado">${['pendente', 'confirmado', 'cancelado'].map(e => `<label><input type="radio" name="estado" value="${e}" ${e === (c.estado || 'pendente') ? 'checked' : ''}><span>${e}</span></label>`).join('')}</div>
      <textarea name="notas" rows="2" placeholder="Notas" aria-label="Notas">${esc(c.notas || '')}</textarea><button class="btn" type="submit">Guardar</button></form>`);
    $('#ag-f').onsubmit = e => { e.preventDefault(); run(async () => {
      const v = Object.fromEntries(new FormData(e.target)), ini = new Date(`${v.dia}T${v.hora}:00+01:00`), f = new Date(`${v.dia}T${v.ate}:00+01:00`), fim = f > ini ? f : new Date(+f + 864e5);
      if (v.estado !== 'cancelado') {
        let s = sb.from('agendamentos').select('nome').neq('estado', 'cancelado').lt('inicio', fim.toISOString()).gt('fim', ini.toISOString()).limit(1);
        if (ed) s = s.neq('id', c.id);
        const k = await s; if (k.error) throw k.error;
        if (k.data.length && !confirm(`Já tens ${k.data[0].nome} a essa hora. Guardar na mesma?`)) return;
      }
      const linha = { nome: v.nome, contacto: v.contacto, assunto: v.assunto, inicio: ini.toISOString(), fim: fim.toISOString(), estado: v.estado, notas: v.notas };
      if ('tipo_id' in v) linha.tipo_id = v.tipo_id || null;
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
