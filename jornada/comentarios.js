// Comentários por baixo do vídeo. O texto entra sempre com textContent.
window.XiriSimbolos = (p, alvo) => {
  if (!p) return;
  if (p.mestre) alvo.insertAdjacentHTML('beforeend', window.XiriLupa?.('') || '');
  const g = Math.min(5, p.gaviao || 0), fase = window.XiriConta?.FASES[g];
  if (g && fase) { const s = document.createElement('span'); s.className = 'fd-gv'; s.innerHTML = '<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">' + fase[1] + '</svg>'; s.title = 'Gavião: ' + fase[0]; s.setAttribute('aria-label', s.title); alvo.append(s); }
};
// "area" permite usar o mesmo desenho noutra área (CLUBI), com as suas próprias tabelas.
window.XiriComentarios = (capitulo, titulo, area) => {
  const T = area || { tabela: 'comentarios', chave: 'capitulo', gostos: 'comentario_gostos', reaccoes: 'comentario_reaccoes' };
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const bt = (x, f, c) => { const b = el('button', c || 'com-b', x); b.type = 'button'; b.onclick = f; return b; };
  const I = { gosto: 'M7 11v9H4v-9zm0 0 4-8c2 0 3 1 2.5 3L13 9h6c1.500 0 2 1 1.700 2.500l-1.500 7c-.3 1-1 1.500-2 1.500H7', resp: 'M4 5h16v11H9l-5 4z', part: 'M14 5l7 7-7 7v-4C8 15 5 17 3 20c1-7 5-10 11-11z', lixo: 'M5 7h14M9 7V4h6v3m-9 0 1 13h10l1-13', nao: 'M7 13V4H4v9zm0 0 4 8c2 0 3-1 2.500-3L13 15h6c1.500 0 2-1 1.700-2.500l-1.500-7c-.3-1-1-1.500-2-1.500H7', den: 'M5 21V4h13l-2 4 2 4H5', env: 'M3 11 21 3l-8 18-2-8z' };
  const ico = (n, rot, f, num) => { const b = bt('', f, 'com-i'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + I[n] + '"/></svg>'; if (num) b.append(String(num)); b.setAttribute('aria-label', rot); b.title = rot; return b; };
  const fotos = {}, avatar = c => { const a = el('span', 'com-av', (c.nome || '?').charAt(0).toUpperCase()); if (area) { if (/^https:\/\/[^"\s)]+$/.test(c.foto_url || '')) { a.textContent = ''; a.style.backgroundImage = 'url("' + c.foto_url + '")'; } return a; } (fotos[c.user_id] ||= window.XiriSB.storage.from('avatars').download(c.user_id + '/foto.jpg').then(r => r.data && URL.createObjectURL(r.data))).then(u => { if (u) { a.textContent = ''; a.style.backgroundImage = 'url(' + u + ')'; } }); return a; };
  const raiz = el('section', 'com'), sb = window.XiriSB;
  const dados = {}, simbolos = (id, alvo) => (dados[id] ||= sb.rpc('perfil_membro', { p_user: id }).then(r => r.data?.[0])).then(p => window.XiriSimbolos(p, alvo));
  let reac = [], todos = [], gostos = [], avisos = [], eu, aberto = true, quantos = 5, busca = '', ordem = 'novos', falha = '';
  const lista = el('div'), topo = el('div', 'com-topo');
  const enviar = (pai, dica) => { const f = el('div', 'com-novo'), t = el('textarea'); t.rows = 1; t.maxLength = 2000; t.placeholder = dica; t.setAttribute('aria-label', dica);
    const b = ico('env', 'Publicar', async () => { const texto = t.value.trim(); if (!texto) return; b.disabled = true; const r = await sb.from(T.tabela).insert({ [T.chave]: capitulo, pai, texto }); b.disabled = false; if (r.error) return void alert('Não foi publicado. Tenta de novo.'); t.value = ''; aberto = true; if (!area) fetch('/api/avisos-push', { method: 'POST' }).catch(() => {}); carregar(); }); f.append(t, b); return f; };
  async function perfil(id) {
    if (area) return;
    const d = el('dialog', 'com-perfil'), capa = el('div', 'com-capa'), foto = el('div', 'com-foto'), corpo = el('div', 'com-dados');
    d.append(capa, foto, corpo, bt('Fechar', () => d.close(), 'action')); d.onclose = () => d.remove(); document.body.append(d); d.showModal();
    const r = await sb.rpc('perfil_membro', { p_user: id }), p = r.data?.[0];
    if (!p) return void corpo.append(el('p', '', 'Não foi possível abrir este perfil.'));
    const selos = el('div', 'selos');
    if (p.mestre) { const m = el('span', 'selo'); m.innerHTML = window.XiriLupa?.('') || ''; m.append('Mestre da Jornada'); selos.append(m); }
    const g = el('span', 'selo'); g.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 12c5-1 7-5 10-5s3 3 6 3l4-1-4 4c-1 5-9 7-13 3z"/></svg>'; g.append('Gavião: ' + ['No ninho', 'A chocar', 'Pequeno', 'Médio', 'Grande', 'A voar'][Math.min(5, p.gaviao || 0)]); selos.append(g);
    corpo.append(el('h3', '', p.nome), selos, el('p', '', 'Na Jornada desde ' + new Date(p.desde).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })), el('p', '', 'Comentários: ' + p.comentarios));
    foto.textContent = p.nome.charAt(0).toUpperCase();
    const imagem = async (ficheiro, alvo) => { const f = await sb.storage.from('avatars').download(id + '/' + ficheiro); if (!f.data) return; const u = URL.createObjectURL(f.data); alvo.textContent = ''; alvo.style.backgroundImage = 'url(' + u + ')'; };
    imagem('foto.jpg', foto); imagem('capa.jpg', capa);
    const redes = await sb.from('perfis_redes').select('ligacoes').eq('user_id', id).maybeSingle(), lig = redes.data?.ligacoes || [];
    const RS = { instagram: 'M4 4h16v16H4zm8 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8m5-1h.01', youtube: 'M3 6h18v12H3zm7 3v6l5-3z', tiktok: 'M14 3v12a4 4 0 1 1-4-4m4-8c1 3 3 5 6 5', facebook: 'M15 3h-2a3 3 0 0 0-3 3v15M7 11h8', linkedin: 'M5 9v11M5 5h.01M10 20V9m0 5c0-6 9-7 9 0v6' };
    lig.filter(u => /^https:\/\//i.test(u)).forEach(u => { const h = new URL(u).hostname.replace('www.', ''), a = el('a', 'com-rede'); a.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (RS[h.split('.')[0]] || 'M10 14l4-4M9 7l2-2a5 5 0 0 1 7 7l-2 2M15 17l-2 2a5 5 0 0 1-7-7l2-2') + '"/></svg>'; a.title = h; a.setAttribute('aria-label', h); a.href = u; a.target = '_blank'; a.rel = 'noopener nofollow'; corpo.append(a); });
    const vd = el('div', 'com-videos'); corpo.append(vd); window.XiriVideos?.(vd, id, false);
    if (id !== eu) return;
    const ed = bt('', () => window.XiriEditarPerfil(), 'com-editar'); ed.setAttribute('aria-label', 'Editar o perfil'); ed.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/></svg>'; corpo.append(ed);
  }
  if (!area) window.XiriPerfil = async id => { eu ||= (await sb.auth.getSession()).data.session?.user.id; return perfil(id); };
  const gs = id => gostos.filter(g => g.comentario === id);
  // Como no YouTube: nome e tempo, texto, ícones por baixo, resto em "mais opções", respostas recolhidas.
  const abertas = new Set();
  const ha = d => { const s = (Date.now() - new Date(d)) / 1000; for (const [n, um_, mais] of [[31536000, 'ano', 'anos'], [2592000, 'mês', 'meses'], [86400, 'dia', 'dias'], [3600, 'h', 'h'], [60, 'min', 'min']]) { const k = Math.floor(s / n); if (k) return 'há ' + k + ' ' + (k > 1 ? mais : um_); } return 'agora'; };
  function um(c) {
    const d = el('article', 'yc' + (c.pai ? ' resposta' : '')), corpo = el('div', 'yc-corpo'), a = el('div', 'yc-ac'), meu = gs(c.id).some(g => g.user_id === eu);
    const av = avatar(c); av.onclick = () => perfil(c.user_id);
    const cab = el('div', 'yc-cab'); cab.append(bt(c.nome, () => perfil(c.user_id), 'yc-nome'), el('small', '', '• ' + ha(c.criado))); if (!area) simbolos(c.user_id, cab.firstChild); else if (area.emblema) cab.firstChild.insertAdjacentHTML('beforeend', area.emblema(c.user_id));
    const texto = el('p', 'yc-texto', c.texto); texto.onclick = () => texto.classList.toggle('todo');
    const tem = t => reac.some(r => r.comentario === c.id && r.user_id === eu && r.tipo === t);
    const alterna = async t => { const q = sb.from(T.reaccoes); const r = await (tem(t) ? q.delete().eq('comentario', c.id).eq('user_id', eu).eq('tipo', t) : q.insert({ comentario: c.id, tipo: t })); if (r.error) return alert('Não foi possível.'); carregar(); };
    a.append(ico('gosto', meu ? 'Retirar gosto' : 'Gostar', async () => { const q = sb.from(T.gostos); await (meu ? q.delete().eq('comentario', c.id).eq('user_id', eu) : q.insert({ comentario: c.id })); carregar(); }, gs(c.id).length || ''));
    if (meu) a.lastChild.classList.add('on');
    a.append(ico('nao', 'Não gosto', () => alterna('nao'))); if (tem('nao')) a.lastChild.classList.add('on');
    a.append(ico('resp', 'Responder', () => { if (corpo.querySelector('.com-novo')) return; const f = enviar(c.pai || c.id, 'Responde a ' + c.nome); a.after(f); f.querySelector('textarea').focus(); }));
    const mais = el('details', 'yc-mais'), menu = el('div'); mais.append(el('summary', '', '⋮'), menu); mais.firstChild.setAttribute('aria-label', 'Mais opções');
    menu.append(bt('Partilhar', () => window.XiriPartilhar(area ? 'CLUBI: comentário' : 'Comentário', titulo, c.texto)));
    if (raiz.chefe && !c.pai) menu.append(bt(c.fixado ? 'Desafixar' : 'Fixar', async () => { const r = area ? await sb.from(T.tabela).update({ fixado: !c.fixado }).eq('id', c.id) : await sb.rpc('fixar_comentario', { p_id: c.id, p_fixar: !c.fixado }); if (r.error) return alert('Não foi possível fixar.'); carregar(); }));
    if (c.fixado) corpo.append(el('small', 'com-fixado', 'Fixado'));
    if (c.user_id === eu || (area && raiz.chefe)) menu.append(bt('Apagar', async () => { if (!confirm('Apagar este comentário?')) return; await sb.from(T.tabela).delete().eq('id', c.id); carregar(); }));
    else menu.append(bt(tem('denuncia') ? 'Retirar denúncia' : 'Denunciar', () => { if (tem('denuncia') || confirm('Denunciar este comentário?')) alterna('denuncia'); }));
    corpo.append(cab, texto, a);
    const resp = c.pai ? [] : todos.filter(r => r.pai === c.id).reverse();
    if (resp.length) { const aberta = abertas.has(c.id); corpo.append(bt((aberta ? '▴ ' : '▾ ') + resp.length + (resp.length > 1 ? ' respostas' : ' resposta'), () => { aberta ? abertas.delete(c.id) : abertas.add(c.id); desenhar(); }, 'yc-ver')); if (aberta) resp.forEach(r => corpo.append(um(r))); }
    d.append(av, corpo, mais);
    return d;
  }
  function desenhar() {
    lista.textContent = ''; topo.hidden = !aberto;
    if (falha) return lista.append(el('p', '', falha));
    raiz.dispatchEvent(new CustomEvent('total', { detail: todos.length }));
    const q = busca.toLowerCase(), tem = c => (c.nome + ' ' + c.texto).toLowerCase().includes(q);
    let base = todos.filter(c => !c.pai && (tem(c) || todos.some(r => r.pai === c.id && tem(r))));
    if (ordem === 'gostos') base.sort((a, b) => gs(b.id).length - gs(a.id).length);
    base.sort((a, b) => !!b.fixado - !!a.fixado);
    if (avisos.length) lista.append(bt(avisos.length + ' novidades: ' + avisos[0].texto + ' Marcar como vistas', async () => { await sb.from('comentario_avisos').update({ visto: true }).in('id', avisos.map(a => a.id)); carregar(); }, 'com-aviso'));
    base.slice(0, aberto ? quantos : 1).forEach(c => lista.append(um(c)));
    if (!base.length) lista.append(el('p', '', busca ? 'Nada encontrado.' : 'Sê a primeira pessoa a comentar.'));
    if (!aberto && todos.length) lista.append(bt('Ver os ' + todos.length + ' comentários', () => { aberto = true; desenhar(); }, 'com-b'));
    else if (aberto && base.length > quantos) lista.append(bt('Ver mais', () => { quantos += 10; desenhar(); }, 'action'));
  }
  async function carregar() {
    eu = (await sb.auth.getSession()).data.session?.user.id;
    const r = await sb.from(T.tabela).select('*').eq(T.chave, capitulo).order('criado', { ascending: false }).limit(500);
    if (r.error) { falha = 'Os comentários não estão disponíveis de momento.'; return desenhar(); }
    todos = r.data;
    const chefe = area ? area.admin : (await sb.rpc('xiri_e_admin')).data === true; raiz.chefe = chefe;
    const [g, a] = await Promise.all([todos.length ? sb.from(T.gostos).select('comentario,user_id').in('comentario', todos.map(c => c.id)) : { data: [] }, area ? { data: [] } : sb.from('comentario_avisos').select('id,texto').eq('capitulo', capitulo).eq('visto', false).order('id', { ascending: false })]);
    reac = todos.length ? (await sb.from(T.reaccoes).select('comentario,user_id,tipo').eq('user_id', eu)).data || [] : [];
    gostos = g.data || []; avisos = a.data || []; desenhar();
  }
  const s = el('input'); s.type = 'search'; s.placeholder = 'Pesquisar'; s.setAttribute('aria-label', 'Pesquisar comentários'); s.oninput = () => { busca = s.value; desenhar(); };
  const chips = [['gostos', 'Principais'], ['novos', 'Mais recentes']].map(([v, x]) => bt(x, () => { ordem = v; chips.forEach(n => n.setAttribute('aria-pressed', n === chips[v === 'gostos' ? 0 : 1])); desenhar(); }, 'yc-chip'));
  chips.forEach((n, i) => n.setAttribute('aria-pressed', i === 1));
  topo.append(...chips, s);
  raiz.append(el('h2', 'ep-titulo', 'Comentários'), topo, lista, enviar(null, 'Adiciona um comentário')); carregar();
  return raiz;
};

// Fechada por defeito: mostra o número e o último comentário; abre ao toque.
window.XiriComentariosCaixa = (id, titulo, area) => {
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const cartao = el('div', 'com-caixa'), topo = el('button', 'com-caixa-topo'), nome = el('b', '', 'Comentários'), ultimo = el('span');
  let corpo;
  const contar = n => { nome.textContent = 'Comentários (' + n + ')'; };
  topo.type = 'button'; topo.setAttribute('aria-expanded', 'false'); topo.append(nome, ultimo); cartao.append(topo);
  topo.onclick = () => {
    if (!corpo) { corpo = window.XiriComentarios(id, titulo, area); corpo.addEventListener('total', e => contar(e.detail)); cartao.append(corpo); }
    else corpo.hidden = !corpo.hidden;
    topo.setAttribute('aria-expanded', String(!corpo.hidden)); cartao.classList.toggle('aberto', !corpo.hidden);
  };
  const t = area || { tabela: 'comentarios', chave: 'capitulo' };
  window.XiriSB.from(t.tabela).select(t.emblema ? 'nome,texto,user_id' : 'nome,texto', { count: 'exact' }).eq(t.chave, id).order('criado', { ascending: false }).limit(1)
    .then(r => { if (r.error) return; contar(r.count || 0); ultimo.textContent = r.data[0] ? r.data[0].nome + (t.emblema?.(r.data[0].user_id) ? ' 🫶' : '') + ': ' + r.data[0].texto : ''; });
  return cartao;
};
