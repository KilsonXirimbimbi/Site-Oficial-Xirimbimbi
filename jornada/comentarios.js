// Comentários por baixo do vídeo. O texto entra sempre com textContent.
window.XiriComentarios = (capitulo, titulo) => {
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const bt = (x, f, c) => { const b = el('button', c || 'com-b', x); b.type = 'button'; b.onclick = f; return b; };
  const raiz = el('section', 'com'), sb = window.XiriSB;
  let todos = [], gostos = [], avisos = [], eu, aberto = false, quantos = 5, busca = '', ordem = 'novos', falha = '';
  const lista = el('div'), topo = el('div', 'com-topo');
  const enviar = (pai, dica) => { const f = el('div', 'com-novo'), t = el('textarea'); t.rows = 1; t.maxLength = 2000; t.placeholder = dica; t.setAttribute('aria-label', dica);
    const b = bt('Publicar', async () => { const texto = t.value.trim(); if (!texto) return; b.disabled = true; const r = await sb.from('comentarios').insert({ capitulo, pai, texto }); b.disabled = false; if (r.error) return void (b.textContent = 'Falhou. Tentar de novo'); t.value = ''; aberto = true; fetch('/api/avisos-push', { method: 'POST' }).catch(() => {}); carregar(); }, 'action primary'); f.append(t, b); return f; };
  async function perfil(id) {
    const d = el('dialog', 'com-perfil'), capa = el('div', 'com-capa'), foto = el('div', 'com-foto'), corpo = el('div', 'com-dados');
    d.append(capa, foto, corpo, bt('Fechar', () => d.close(), 'action')); d.onclose = () => d.remove(); document.body.append(d); d.showModal();
    const r = await sb.rpc('perfil_membro', { p_user: id }), p = r.data?.[0];
    if (!p) return void corpo.append(el('p', '', 'Não foi possível abrir este perfil.'));
    corpo.append(el('h3', '', p.nome), el('p', '', 'Na Jornada desde ' + new Date(p.desde).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })), el('p', '', 'Comentários: ' + p.comentarios));
    foto.textContent = p.nome.charAt(0).toUpperCase();
    const imagem = async (ficheiro, alvo) => { const f = await sb.storage.from('avatars').download(id + '/' + ficheiro); if (!f.data) return; const u = URL.createObjectURL(f.data); alvo.textContent = ''; alvo.style.backgroundImage = 'url(' + u + ')'; };
    imagem('foto.jpg', foto); imagem('capa.jpg', capa);
    const redes = await sb.from('perfis_redes').select('ligacoes').eq('user_id', id).maybeSingle(), lig = redes.data?.ligacoes || [];
    lig.filter(u => /^https:\/\//i.test(u)).forEach(u => { const a = el('a', 'com-rede', new URL(u).hostname.replace('www.', '')); a.href = u; a.target = '_blank'; a.rel = 'noopener nofollow'; corpo.append(a); });
    if (id !== eu) return;
    corpo.append(bt('Partilhar perfil', () => { d.close(); window.XiriPartilhar('Perfil', p.nome, 'Membro de A Jornada do Criador.'); }, 'action'));
    if (!redes.error) corpo.append(bt('Editar redes', async () => { const t = prompt('Ligações (https), separadas por espaços', lig.join(' ')); if (t === null) return;
      const ligacoes = t.split(/\s+/).filter(u => /^https:\/\/[^\s/]+\.[^\s]+$/i.test(u)).slice(0, 5); const r = await sb.from('perfis_redes').upsert({ user_id: eu, ligacoes }); if (r.error) return alert('Não foi possível guardar.'); d.close(); perfil(id); }, 'action'));
    const rot = el('label', 'action', 'Mudar capa'), inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true; rot.append(inp); corpo.append(rot);
    inp.onchange = async () => { try {
      const img = await createImageBitmap(inp.files[0]), c = el('canvas'), k = Math.min(1, 1200 / img.width); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .82));
      const up = await sb.storage.from('avatars').upload(id + '/capa.jpg', blob, { contentType: 'image/jpeg', upsert: true }); if (up.error) throw up.error;
      imagem('capa.jpg', capa);
    } catch { corpo.append(el('p', '', 'Não foi possível guardar a capa.')); } };
  }
  const gs = id => gostos.filter(g => g.comentario === id);
  function um(c) {
    const d = el('article', 'com-um'), a = el('div', 'com-ac'), meu = gs(c.id).some(g => g.user_id === eu);
    d.append(bt(c.nome, () => perfil(c.user_id), 'com-nome'), el('small', '', ' ' + new Date(c.criado).toLocaleDateString('pt-PT')), el('p', '', c.texto));
    a.append(bt((meu ? 'Gostaste' : 'Gostar') + (gs(c.id).length ? ' ' + gs(c.id).length : ''), async () => { const q = sb.from('comentario_gostos'); await (meu ? q.delete().eq('comentario', c.id).eq('user_id', eu) : q.insert({ comentario: c.id })); carregar(); }));
    if (!c.pai) a.append(bt('Responder', () => { if (!d.querySelector('.com-novo')) { const f = enviar(c.id, 'Responde a ' + c.nome); a.after(f); f.firstChild.focus(); } }));
    a.append(bt('Partilhar', () => window.XiriPartilhar('Comentário', titulo, c.texto)));
    if (c.user_id === eu) a.append(bt('Apagar', async () => { if (!a.dataset.ok) { a.dataset.ok = 1; a.lastChild.textContent = 'Confirmar'; return; } await sb.from('comentarios').delete().eq('id', c.id); carregar(); }));
    d.append(a); if (!c.pai) todos.filter(r => r.pai === c.id).reverse().forEach(r => d.append(um(r)));
    return d;
  }
  function desenhar() {
    lista.textContent = ''; topo.hidden = !aberto;
    if (falha) return lista.append(el('p', '', falha));
    const q = busca.toLowerCase(), tem = c => (c.nome + ' ' + c.texto).toLowerCase().includes(q);
    let base = todos.filter(c => !c.pai && (tem(c) || todos.some(r => r.pai === c.id && tem(r))));
    if (ordem === 'gostos') base.sort((a, b) => gs(b.id).length - gs(a.id).length);
    if (avisos.length) lista.append(bt(avisos.length + ' novidades: ' + avisos[0].texto + ' Marcar como vistas', async () => { await sb.from('comentario_avisos').update({ visto: true }).in('id', avisos.map(a => a.id)); carregar(); }, 'com-aviso'));
    base.slice(0, aberto ? quantos : 2).forEach(c => lista.append(um(c)));
    if (!base.length) lista.append(el('p', '', busca ? 'Nada encontrado.' : 'Sê a primeira pessoa a comentar.'));
    if (!aberto && todos.length) lista.append(bt('Ver comentários (' + todos.length + ')', () => { aberto = true; desenhar(); }, 'action'));
    else if (aberto && base.length > quantos) lista.append(bt('Ver mais', () => { quantos += 10; desenhar(); }, 'action'));
  }
  async function carregar() {
    eu = (await sb.auth.getSession()).data.session?.user.id;
    const r = await sb.from('comentarios').select('*').eq('capitulo', capitulo).order('criado', { ascending: false }).limit(500);
    if (r.error) { falha = 'Os comentários não estão disponíveis de momento.'; return desenhar(); }
    todos = r.data;
    const [g, a] = await Promise.all([todos.length ? sb.from('comentario_gostos').select('comentario,user_id').in('comentario', todos.map(c => c.id)) : { data: [] }, sb.from('comentario_avisos').select('id,texto').eq('capitulo', capitulo).eq('visto', false).order('id', { ascending: false })]);
    gostos = g.data || []; avisos = a.data || []; desenhar();
  }
  const s = el('input'), o = el('select'); s.type = 'search'; s.placeholder = 'Pesquisar'; s.setAttribute('aria-label', 'Pesquisar comentários'); s.oninput = () => { busca = s.value; desenhar(); };
  o.setAttribute('aria-label', 'Ordenar'); [['novos', 'Mais recentes'], ['gostos', 'Mais gostados']].forEach(([v, x]) => { const n = el('option', '', x); n.value = v; o.append(n); }); o.onchange = () => { ordem = o.value; desenhar(); };
  topo.append(s, o); topo.hidden = true;
  raiz.append(el('h2', 'ep-titulo', 'Comentários'), enviar(null, 'Escreve um comentário'), topo, lista); carregar();
  return raiz;
};
