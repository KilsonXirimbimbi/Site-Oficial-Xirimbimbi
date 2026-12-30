// Feed da Jornada, ranking de publicações e apresentação das novidades.
window.XiriFeed = async c => {
  const sb = window.XiriSB, el = (t, k, x) => { const n = document.createElement(t); if (k) n.className = k; if (x != null) n.textContent = x; return n; };
  const botao = (x, f, k) => { const b = el('button', k, x); b.type = 'button'; b.onclick = f; return b; };
  const perfil = id => { if (!window.XiriPerfil) window.XiriComentarios('0', ''); window.XiriPerfil(id); };
  c.textContent = ''; const top = el('div', 'fd-top'), lista = el('div', 'fd'), mais = botao('Ver mais', () => { n += 6; desenhar(); }, 'action');
  const novo = el('div', 'fd-novo'); novo.hidden = true;
  const publicar = botao('Publicar vídeo', () => { novo.hidden = !novo.hidden; if (!novo.firstChild) sb.auth.getSession().then(({ data }) => window.XiriVideos(novo, data.session.user.id, true, true, () => window.XiriFeed(c))); }, 'action primary fd-publicar');
  c.append(el('h1', '', 'Feed'), publicar, novo, top, lista, mais);
  const [r, k] = await Promise.all([sb.rpc('feed_jornada'), sb.rpc('ranking_publicacoes')]);
  if (r.error || !r.data) return void lista.append(el('p', '', 'O Feed não está disponível de momento.'));
  (k.data || []).forEach((x, i) => top.append(botao((i + 1) + '. ' + x.nome + ' · ' + x.total, () => perfil(x.user_id), 'selo')));
  let n = 6, filtro = 'Recentes';
  const am = new Set(((await sb.rpc('amigos')).data || []).map(x => x.id)), eu = (await sb.auth.getSession()).data.session.user.id;
  const regras = { Recentes: () => true, Amigos: v => am.has(v.user_id), 'Sugestões': v => v.user_id !== eu && !am.has(v.user_id), Mestres: v => v.mestre, Meus: v => v.user_id === eu };
  const barra = el('div', 'fd-filtros');
  Object.keys(regras).forEach(k => barra.append(botao(k, () => { filtro = k; n = 6; desenhar(); }, 'selo')));
  top.before(barra);
  // Autor: foto, nome, lupa do Mestre e gavião na fase em que está.
  const fotos = {}, foto = id => fotos[id] ||= sb.storage.from('avatars').download(id + '/foto.jpg').then(x => x.data ? URL.createObjectURL(x.data) : null).catch(() => null);
  function autor(v) {
    const b = botao('', () => perfil(v.user_id), 'fd-autor'), av = el('span', 'fd-av', (v.nome || 'C').charAt(0).toUpperCase());
    foto(v.user_id).then(u => { if (u) { const im = el('img'); im.src = u; im.alt = ''; av.replaceChildren(im); } });
    b.append(av, el('b', '', v.nome));
    if (v.mestre) b.insertAdjacentHTML('beforeend', window.XiriLupa?.('') || '');
    const g = Math.min(5, v.gaviao || 0), fase = window.XiriConta?.FASES[g];
    if (g && fase) { const s = el('span', 'fd-gv'); s.innerHTML = '<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">' + fase[1] + '</svg>'; s.title = 'Gavião: ' + fase[0]; s.setAttribute('aria-label', s.title); b.append(s); }
    return b;
  }
  function desenhar() { lista.textContent = ''; const vistos = new Set(), vs = r.data.filter(regras[filtro]).sort((a, b) => String(b.criado).localeCompare(a.criado)).filter(v => !vistos.has(v.url) && vistos.add(v.url)); mais.hidden = vs.length <= n; [...barra.children].forEach(b => b.setAttribute('aria-pressed', b.textContent === filtro));
    if (!vs.length) lista.append(el('p', '', r.data.length ? 'Nada neste filtro.' : 'Ainda não há vídeos. Publica o primeiro.'));
    const previas = [];
    vs.slice(0, n).forEach(v => { const i = window.XiriLerVideo(v.url); if (!i) return; const largo = i.rede === 'YouTube' && !/shorts/.test(v.url) ? ' largo' : '', a = el('article', 'fd-um'), p = el('button', 'vd-play' + largo, i.rede); p.type = 'button'; p.style.backgroundImage = (i.capa ? 'url(' + i.capa + '), ' : '') + 'url(/assets/images/jornada-lupa-horizontal.jpg)'; p.style.backgroundSize = 'cover';
      p.onclick = () => { const f = el('iframe', largo.trim()); f.src = i.src; f.allow = 'autoplay; encrypted-media; fullscreen'; f.title = 'Vídeo'; p.replaceWith(f); };
      a.append(autor(v), p, el('p', '', v.legenda || ''), window.XiriComentariosCaixa('vid:' + v.id, v.legenda || 'Vídeo no Feed')); lista.append(a); previas.push({ v, b: p, i }); });
    window.XiriPrevias(previas); }
  desenhar();
};
window.XiriNovidades = async ir => {
  const sb = window.XiriSB, u = (await sb.auth.getSession()).data.session?.user;
  if (!u || u.user_metadata?.novidades_1 || document.querySelector('.nv, .guia')) return;
  const passos = [['Feed', 'Vê os vídeos da comunidade.', 'feed'], ['O teu perfil', 'Junta vídeos, capa e redes.', 'conta'], ['Mensagens', 'Mantém premida uma mensagem para reagir ou apagar.', 'mensagens']];
  let i = 0; const d = document.createElement('dialog'); d.className = 'ch-menu nv';
  const fim = () => { d.close(); d.remove(); sb.auth.updateUser({ data: { novidades_1: true } }); };
  const mostra = () => { d.textContent = ''; const [t, x, s] = passos[i], h = document.createElement('h3'), p = document.createElement('p'); h.textContent = t; p.textContent = x; d.append(h, p);
    [['Experimentar', () => { fim(); ir(s); }], [i < passos.length - 1 ? 'Seguinte' : 'Fechar', () => { if (++i < passos.length) mostra(); else fim(); }]].forEach(([r, f]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ch-item'; b.textContent = r; b.onclick = f; d.append(b); }); };
  d.oncancel = fim; mostra(); document.body.append(d); d.showModal();
};
