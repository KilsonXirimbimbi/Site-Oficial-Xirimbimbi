/* Notas privadas do membro: nos mapas, nas referências da Biblioteca e livres. A privacidade é garantida pela base de dados (RLS). */
(() => {
'use strict';
const TIPOS = { mapa: 'Episódio', biblioteca: 'Biblioteca', livre: 'Nota livre' };
let sb, user, notas = [], erroCarga = false, filtro = { q: '', tipo: '', ref: '' };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const botao = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
const semAcentos = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const dia = s => new Date(s).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' });
const ordenar = () => notas.sort((a, b) => new Date(b.actualizado) - new Date(a.actualizado));

async function carregar(cliente, quem) {
  sb = cliente; user = quem; filtro = { q: '', tipo: '', ref: '' };
  const { data, error } = await sb.from('notas').select('*').order('actualizado', { ascending: false }).limit(1000);
  erroCarga = !!error; notas = data || [];
}
const contar = (tipo, ref) => notas.filter(n => n.tipo === tipo && n.ref_id === String(ref)).length;

/* ---------- Área de escrita ---------- */
function abrir({ nota, tipo = 'livre', ref = null, nome = null, aoFechar, lista } = {}) {
  if (document.querySelector('.nota-fundo')) return;
  const base = nota || { tipo, ref_id: ref == null ? null : String(ref), ref_nome: nome, titulo: '', subtitulo: '', corpo: '' };
  let id = base.id || null, sujo = false, espera = null, fila = Promise.resolve(true);
  const chave = 'nota-rascunho:' + user.id + ':' + (id || base.tipo + ':' + (base.ref_id || ''));
  const fundo = el('div', 'nota-fundo'), folha = el('div', 'nota-folha');
  folha.setAttribute('role', 'dialog'); folha.setAttribute('aria-modal', 'true'); folha.setAttribute('aria-label', 'Escrever nota');
  const topo = el('div', 'nota-topo'), estado = el('span', 'nota-estado'); estado.setAttribute('role', 'status');
  const origem = el('p', 'nota-origem', TIPOS[base.tipo] + (base.ref_nome ? ' · ' + base.ref_nome : ''));
  const campo = (tag, cls, rotulo, max, valor) => { const c = el(tag, cls); c.placeholder = rotulo; c.setAttribute('aria-label', rotulo); c.maxLength = max; c.value = valor || ''; if (tag === 'textarea') c.rows = 1; return c; };
  const titulo = campo('textarea', 'nota-titulo', 'Título', 160, base.titulo);
  const sub = campo('textarea', 'nota-sub', 'Subtítulo', 240, base.subtitulo);
  const corpo = campo('textarea', 'nota-corpo', 'Começa a escrever…', 40000, base.corpo);
  const campos = [titulo, sub, corpo];
  const palavras = el('span', 'nota-palavras');
  const crescer = c => { const y = folha.scrollTop; c.style.height = 'auto'; c.style.height = c.scrollHeight + 'px'; folha.scrollTop = y; };
  const contarPalavras = () => { const n = corpo.value.trim().split(/\s+/).filter(Boolean).length; palavras.textContent = n === 1 ? '1 palavra' : n + ' palavras'; };
  const vazia = () => campos.every(c => !c.value.trim());
  const rascunho = v => { try { v ? localStorage.setItem(chave, JSON.stringify(v)) : localStorage.removeItem(chave); } catch {} };
  const valores = () => ({ titulo: titulo.value, subtitulo: sub.value, corpo: corpo.value });

  // As gravações seguem em fila, para uma nota nova nunca ser criada duas vezes.
  const guardar = () => {
    clearTimeout(espera);
    fila = fila.then(async () => {
      if (!sujo || (!id && vazia())) return true;
      const v = valores(); sujo = false; estado.textContent = 'A guardar…';
      const dados = { ...v, actualizado: new Date().toISOString() };
      let r;
      try {
        r = id ? await sb.from('notas').update(dados).eq('id', id).select().single()
          : await sb.from('notas').insert({ ...dados, tipo: base.tipo, ref_id: base.ref_id, ref_nome: base.ref_nome }).select().single();
      } catch (e) { r = { error: e }; }
      if (r.error || !r.data) { sujo = true; estado.textContent = 'Não guardado. O texto fica neste dispositivo.'; return false; }
      id = r.data.id; notas = notas.filter(n => n.id !== id); notas.push(r.data); ordenar();
      if (!sujo) { rascunho(null); estado.textContent = 'Guardado'; }
      return true;
    });
    return fila;
  };
  const mudou = c => { sujo = true; rascunho(valores()); estado.textContent = 'Por guardar'; crescer(c); contarPalavras(); clearTimeout(espera); espera = setTimeout(guardar, 1200); };
  campos.forEach(c => { c.oninput = () => mudou(c); });
  titulo.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sub.focus(); } };
  sub.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); corpo.focus(); } };

  const antesDeSair = e => { if (sujo) { e.preventDefault(); e.returnValue = ''; } };
  const sairDaPagina = () => { if (document.hidden) guardar(); };
  const remover = () => { fundo.remove(); document.body.classList.remove('nota-aberta'); window.removeEventListener('beforeunload', antesDeSair); document.removeEventListener('visibilitychange', sairDaPagina); aoFechar?.(); };
  const fechar = async () => {
    const ok = await guardar();
    if (!ok && !confirm('Não foi possível guardar. Fechar na mesma? O rascunho fica neste dispositivo.')) return;
    remover();
  };
  const apagar = async () => {
    if (!confirm('Apagar esta nota? Não se pode desfazer.')) return;
    clearTimeout(espera); sujo = false; await fila;
    if (id) { const { error } = await sb.from('notas').delete().eq('id', id); if (error) { estado.textContent = 'Não foi possível apagar.'; return; } notas = notas.filter(n => n.id !== id); }
    rascunho(null); remover();
  };
  // As teclas não passam para a página (no Mapa, as setas mudariam de capítulo).
  fundo.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') fechar(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); guardar(); } };
  topo.append(botao('← Voltar', 'action', fechar), estado, botao('Guardar', 'action primary', async () => { if (vazia() && !id) { estado.textContent = 'Escreve alguma coisa primeiro.'; return; } sujo = true; await guardar(); }));
  const pe = el('div', 'nota-pe'); pe.append(palavras, botao('Apagar nota', 'link', apagar));
  const todas = lista || notas.slice(), pos = todas.findIndex(n => n.id === id);
  const passar = async d => { if (pos < 0 || todas.length < 2 || !await guardar()) return; const n = todas[(pos + d + todas.length) % todas.length]; remover(); abrir({ nota: notas.find(k => k.id === n.id) || n, aoFechar, lista: todas }); };
  if (pos >= 0 && todas.length > 1) {
    const a = botao('‹', 'action', () => passar(-1)), z = botao('›', 'action', () => passar(1));
    a.setAttribute('aria-label', 'Nota anterior'); z.setAttribute('aria-label', 'Nota seguinte'); pe.prepend(a, z);
    let x, y;
    fundo.ontouchstart = e => { e.stopPropagation(); x = e.touches[0].clientX; y = e.touches[0].clientY; };
    fundo.ontouchend = e => { e.stopPropagation(); const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) passar(dx < 0 ? 1 : -1); };
  }
  folha.append(topo, origem, titulo, sub, corpo, pe); fundo.append(folha); document.body.append(fundo); document.body.classList.add('nota-aberta');
  window.addEventListener('beforeunload', antesDeSair); document.addEventListener('visibilitychange', sairDaPagina);

  // Recupera o que ficou por guardar (falta de rede, janela fechada).
  try { const r = JSON.parse(localStorage.getItem(chave) || 'null'); if (r) { titulo.value = r.titulo || ''; sub.value = r.subtitulo || ''; corpo.value = r.corpo || ''; sujo = true; estado.textContent = 'Rascunho recuperado. Carrega em Guardar.'; } } catch {}
  campos.forEach(crescer); contarPalavras();
  (titulo.value ? corpo : titulo).focus();
}

/* ---------- Botões no Mapa e na Biblioteca ---------- */
function barra(tipo, ref, nome, aoFechar, verTodas) {
  const d = el('div', 'nota-barra'), n = contar(tipo, ref);
  const bn = botao('Escrever nota', 'action', e => { e.stopPropagation(); abrir({ tipo, ref, nome, aoFechar }); });
  bn.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;vertical-align:middle;margin-right:6px"><path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h3"/></svg>');
  d.append(bn);
  if (n) d.append(botao(n === 1 ? '1 nota' : n + ' notas', 'link', e => { e.stopPropagation(); filtro = { q: '', tipo, ref: tipo + ':' + ref }; verTodas(); }));
  return d;
}

/* ---------- Notas ao lado do episódio: escreve-se logo, sem abrir janelas ---------- */
function painel(tipo, ref, nome, verTodas) {
  ref = String(ref);
  const d = el('section', 'ep-notas'); d.setAttribute('aria-label', 'As tuas notas');
  const cab = el('div', 'ep-notas-cab'), estado = el('span', 'ep-estado', 'Só tu vês'); estado.setAttribute('role', 'status'); cab.append(el('h2', '', 'As tuas notas'), estado);
  const abas = el('div', 'ep-abas'), folha = el('div', 'ep-folha'), pe = el('div', 'ep-notas-pe');
  const titulo = el('input'), corpo = el('textarea'); titulo.maxLength = 160; titulo.placeholder = 'Título'; titulo.setAttribute('aria-label', 'Título da nota'); corpo.maxLength = 40000; corpo.placeholder = 'Começa a escrever…'; corpo.setAttribute('aria-label', 'Nota');
  folha.append(titulo, corpo);
  const minhas = () => notas.filter(n => n.tipo === tipo && n.ref_id === ref);
  let id = null, sujo = false, espera = null, fila = Promise.resolve(true);
  const chave = () => 'nota-rascunho:' + user.id + ':' + (id || tipo + ':' + ref);
  const rascunho = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };
  const desenharAbas = () => {
    abas.textContent = '';
    minhas().forEach(n => { const b = botao(n.titulo.trim() || n.corpo.trim().slice(0, 24) || 'Sem título', '', () => mostrar(n.id)); b.setAttribute('aria-pressed', n.id === id); abas.append(b); });
    const nova = botao('+ Nova', '', () => mostrar(null)); nova.setAttribute('aria-pressed', !id); abas.append(nova);
    apagar.hidden = !id;
  };
  // As gravações seguem em fila; cada uma leva o texto e a nota que estavam no ecrã nesse momento.
  const guardar = () => {
    clearTimeout(espera);
    if (!sujo) return fila;
    const v = { titulo: titulo.value, corpo: corpo.value }, alvo = { id }, k = chave(); sujo = false;
    fila = fila.then(async () => {
      const actual = alvo.id || (id && k.endsWith(tipo + ':' + ref) ? id : null);
      if (!actual && !v.titulo.trim() && !v.corpo.trim()) return true;
      estado.textContent = 'A guardar…';
      const dados = { ...v, actualizado: new Date().toISOString() };
      let r;
      try { r = actual ? await sb.from('notas').update(dados).eq('id', actual).select().single() : await sb.from('notas').insert({ ...dados, subtitulo: '', tipo, ref_id: ref, ref_nome: nome }).select().single(); } catch (e) { r = { error: e }; }
      if (r.error || !r.data) { rascunho(k, v); estado.textContent = 'Não guardado. O texto fica neste dispositivo.'; return false; }
      rascunho(k, null); notas = notas.filter(n => n.id !== r.data.id); notas.push(r.data); ordenar();
      if (!alvo.id && titulo.value === v.titulo && corpo.value.startsWith(v.corpo)) id = r.data.id;
      estado.textContent = 'Guardado'; desenharAbas(); return true;
    });
    return fila;
  };
  const mostrar = async novo => {
    await guardar(); id = novo;
    const n = notas.find(x => x.id === id); titulo.value = n?.titulo || ''; corpo.value = n?.corpo || '';
    estado.textContent = 'Só tu vês';
    try { const r = JSON.parse(localStorage.getItem(chave()) || 'null'); if (r) { titulo.value = r.titulo; corpo.value = r.corpo; sujo = true; estado.textContent = 'Rascunho recuperado'; guardar(); } } catch {}
    desenharAbas();
  };
  const apagar = botao('Apagar esta nota', '', async () => {
    if (!id || !confirm('Apagar esta nota? Não se pode desfazer.')) return;
    clearTimeout(espera); sujo = false; await fila;
    const { error } = await sb.from('notas').delete().eq('id', id);
    if (error) { estado.textContent = 'Não foi possível apagar.'; return; }
    rascunho(chave(), null); notas = notas.filter(n => n.id !== id); id = null; mostrar(minhas()[0]?.id || null);
  });
  const mudou = () => { sujo = true; rascunho(chave(), { titulo: titulo.value, corpo: corpo.value }); estado.textContent = 'Por guardar'; clearTimeout(espera); espera = setTimeout(guardar, 900); };
  titulo.oninput = corpo.oninput = mudou;
  titulo.onblur = corpo.onblur = () => { guardar(); };
  titulo.onkeydown = corpo.onkeydown = e => e.stopPropagation();
  pe.append(botao('Partilhar', '', () => window.XiriPartilhar('Nota', titulo.value, corpo.value)), botao('Ver todas as notas', '', async () => { await guardar(); verTodas(); }), apagar);
  d.append(cab, abas, folha, pe);
  if (erroCarga) { estado.textContent = 'Não foi possível carregar as notas anteriores.'; }
  mostrar(minhas()[0]?.id || null);
  return d;
}

/* ---------- Minhas notas ---------- */
function area(c, { aoAbrirOrigem } = {}) {
  c.textContent = '';
  const cab = el('div', 'nota-cab');
  cab.append(el('h1', '', 'Minhas notas'), botao('Nova nota', 'action primary', () => abrir({ aoFechar: () => area(c, { aoAbrirOrigem }) })));
  c.append(cab);
  if (erroCarga) { c.append(el('div', 'empty', 'Não foi possível carregar as notas. Recarrega a página; se continuar, fala com a equipa.')); return; }
  const filtros = el('div', 'nota-filtros');
  const q = el('input'); q.type = 'search'; q.placeholder = 'Pesquisar nas notas'; q.setAttribute('aria-label', q.placeholder); q.value = filtro.q;
  const escolha = (rotulo, opcoes, valor) => { const s = el('select'); s.setAttribute('aria-label', rotulo); [['', rotulo], ...opcoes].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; s.append(o); }); s.value = valor; return s; };
  const refs = [...new Map(notas.filter(n => n.ref_id).map(n => [n.tipo + ':' + n.ref_id, TIPOS[n.tipo] + ': ' + (n.ref_nome || 'sem nome')])).entries()];
  if (!refs.some(r => r[0] === filtro.ref)) filtro.ref = '';
  const tipo = el('div', 'nota-abas');
  const GRUPOS = [['mapa', 'Episódios'], ['biblioteca', 'Biblioteca'], ['livre', 'Notas livres']];
  [['', 'Todas'], ...GRUPOS].forEach(([v, t]) => { const b = botao(`${t} (${notas.filter(n => !v || n.tipo === v).length})`, 'action', () => { filtro.tipo = v; filtro.ref = ''; area(c, { aoAbrirOrigem }); }); b.setAttribute('aria-pressed', filtro.tipo === v); tipo.append(b); });
  const ref = escolha('Todos os episódios e referências', refs, filtro.ref);
  filtros.append(q, ref); c.append(tipo, filtros);
  const lista = el('div', 'nota-lista'); c.append(lista);
  const desenhar = () => {
    const t = semAcentos(filtro.q);
    const l = notas.filter(n => (!filtro.tipo || n.tipo === filtro.tipo) && (!filtro.ref || n.tipo + ':' + n.ref_id === filtro.ref) && (!t || semAcentos([n.titulo, n.subtitulo, n.corpo, n.ref_nome].join(' ')).includes(t)));
    lista.textContent = '';
    if (!l.length) { lista.append(el('div', 'empty', notas.length ? 'Nenhuma nota com estes filtros.' : 'Ainda não tens notas. Escreve a primeira aqui, num mapa ou numa referência da Biblioteca.')); return; }
    let grupo;
    [...l].sort((a, b) => GRUPOS.findIndex(g => g[0] === a.tipo) - GRUPOS.findIndex(g => g[0] === b.tipo)).forEach(n => {
      if (!filtro.tipo && grupo !== n.tipo) { grupo = n.tipo; lista.append(el('h2', 'nota-grupo', GRUPOS.find(g => g[0] === n.tipo)?.[1] || 'Outras')); }
      const a = el('article', 'card nota-cartao'), abre = botao('', 'nota-abrir', () => abrir({ nota: n, lista: l, aoFechar: () => area(c, { aoAbrirOrigem }) }));
      abre.append(el('small', '', TIPOS[n.tipo] + (n.ref_nome ? ' · ' + n.ref_nome : '')), el('strong', '', n.titulo.trim() || 'Sem título'));
      if (n.subtitulo.trim()) abre.append(el('em', '', n.subtitulo));
      abre.append(el('span', '', n.corpo.slice(0, 220)), el('time', '', dia(n.actualizado)));
      a.append(abre);
      if (n.ref_id && aoAbrirOrigem) a.append(botao(n.tipo === 'mapa' ? 'Abrir o episódio' : 'Abrir a referência', 'link', () => aoAbrirOrigem(n)));
      lista.append(a);
    });
  };
  q.oninput = () => { filtro.q = q.value; desenhar(); };
  ref.onchange = () => { filtro.ref = ref.value; desenhar(); };
  desenhar();
}
window.XiriNotas = { carregar, abrir, barra, area, contar, painel };
})();
