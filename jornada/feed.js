// Feed da Jornada, ranking de publicações e apresentação das novidades.
window.XiriFeed = async c => {
  const sb = window.XiriSB, el = (t, k, x) => { const n = document.createElement(t); if (k) n.className = k; if (x != null) n.textContent = x; return n; };
  const botao = (x, f, k) => { const b = el('button', k, x); b.type = 'button'; b.onclick = f; return b; };
  const perfil = id => { if (!window.XiriPerfil) window.XiriComentarios('0', ''); window.XiriPerfil(id); };
  c.textContent = ''; const top = el('div', 'fd-top'), lista = el('div', 'fd'), mais = botao('Ver mais', () => { n += 4; desenhar(); }, 'action');
  const novo = el('div', 'fd-novo'); novo.hidden = true;
  const publicar = botao('Publicar vídeo', () => { novo.hidden = !novo.hidden; if (!novo.firstChild) sb.auth.getSession().then(({ data }) => window.XiriVideos(novo, data.session.user.id, true, true, () => window.XiriFeed(c))); }, 'action primary fd-publicar');
  c.append(el('h1', '', 'Feed'), publicar, novo, top, lista, mais);
  const [r, k] = await Promise.all([sb.rpc('feed_jornada'), sb.rpc('ranking_publicacoes')]);
  if (r.error || !r.data) return void lista.append(el('p', '', 'O Feed não está disponível de momento.'));
  (k.data || []).forEach((x, i) => top.append(botao((i + 1) + '. ' + x.nome + ' · ' + x.total, () => perfil(x.user_id), 'selo')));
  let n = 4;
  function desenhar() { lista.textContent = ''; mais.hidden = r.data.length <= n;
    if (!r.data.length) lista.append(el('p', '', 'Ainda não há vídeos. Publica o primeiro.'));
    r.data.slice(0, n).forEach(v => { const i = window.XiriLerVideo(v.url); if (!i) return; const largo = i.rede === 'YouTube' && !/shorts/.test(v.url) ? ' largo' : '', a = el('article', 'fd-um'), p = el('button', 'vd-play' + largo, '▶︎ ' + i.rede); p.type = 'button'; if (i.capa) p.style.backgroundImage = 'url(' + i.capa + ')';
      p.onclick = () => { const f = el('iframe', largo.trim()); f.src = i.src; f.allow = 'autoplay; encrypted-media; fullscreen'; f.title = 'Vídeo'; p.replaceWith(f); };
      a.append(botao(v.nome + (v.mestre ? ' · Mestre' : ''), () => perfil(v.user_id), 'com-nome'), p, el('p', '', v.legenda || '')); lista.append(a); }); }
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
