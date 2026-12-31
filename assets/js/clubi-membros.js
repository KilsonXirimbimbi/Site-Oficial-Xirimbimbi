/* Área de membros do CLUBI. O que cada pessoa vê é decidido pela base de dados (RLS); este ficheiro só apresenta. */
(async () => {
  'use strict';
  const { esc, url, paras, linhas, cliente, cfg, ouvir } = window.Clubi;
  const app = document.getElementById('app');
  if (!window.supabase || !cfg.SUPABASE_URL) { app.innerHTML = '<p class="c-wrap">A área de membros ainda não está ligada.</p>'; return; }
  const chegada = location.hash; // ligação recebida por e-mail
  let novaSenha = /type=recovery/.test(chegada);
  const sb = cliente();
  window.XiriSB = window.XiriPresencaSB = sb;
  // Cada [data-coment] da vista recebe a sua caixa de comentários.
  const comentarios = v => v.querySelectorAll('[data-coment]:empty').forEach(n => n.append(window.XiriComentariosCaixa(n.dataset.coment, n.dataset.t, { tabela: 'clubi_comentarios', chave: 'post_id', gostos: 'clubi_comentario_gostos', emblema, reaccoes: 'clubi_comentario_reaccoes', admin })));
  const lugar = (id, titulo) => `<div data-coment="${esc(id)}" data-t="${esc(titulo)}"></div>`;
  const BASE = '/clubi/membros';
  // Cartão em imagem com foto, nome e emblema, para partilhar.
  async function cartao(b) {
    await document.fonts.load('90px "Bebas Neue"').catch(() => {});
    const c = document.createElement('canvas'); c.width = c.height = 1080; const x = c.getContext('2d');
    x.fillStyle = '#2b1800'; x.fillRect(0, 0, 1080, 1080); x.textAlign = 'center';
    const foto = url(membro.foto_url) && await new Promise(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = membro.foto_url; });
    x.save(); x.beginPath(); x.arc(540, 380, 230, 0, 7); x.fillStyle = '#4a2e1f'; x.fill(); x.clip();
    if (foto) { const l = Math.min(foto.width, foto.height); x.drawImage(foto, (foto.width - l) / 2, (foto.height - l) / 2, l, l, 310, 150, 460, 460); }
    else { x.fillStyle = '#fff'; x.font = '200px "Bebas Neue"'; x.fillText(membro.nome.charAt(0).toUpperCase(), 540, 450); }
    x.restore(); x.fillStyle = '#fff'; x.font = '90px "Bebas Neue"'; x.fillText(membro.nome, 540, 720, 980);
    x.fillStyle = x.strokeStyle = '#e8bd4a'; x.fillText('APOIADOR DO CLUBI', 540, 830);
    x.translate(468, 870); x.scale(6, 6); x.lineWidth = 1.6; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(MAO));
    const f = new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'apoiador.png', { type: 'image/png' });
    const dados = { files: [f], text: `${membro.nome} 🫶 é apoiador do CLUBI. ${location.origin}/clubi/entrar/` };
    try { if (navigator.canShare?.(dados)) return await navigator.share(dados); } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); b.textContent = 'Imagem guardada';
  }
  // Emblema de apoiador: mão com coração. Só para quem permitiu e tem apoio confirmado.
  let apoio = new Set();
  const MAO = 'M12 11S8 8.600 8 6a2.200 2.200 0 0 1 4-1.300A2.200 2.200 0 0 1 16 6c0 2.600-4 5-4 5zM3 14h3l4 1.500h4a1.500 1.500 0 0 1 0 3h-4M14 18l5-3c2-.8 3 1.200 1.500 2.300L15 21H9l-3-1H3';
  const emblema = id => apoio.has(id) ? `<svg class="c-emblema" viewBox="0 0 24 24" role="img" aria-label="Apoiador"><path d="${MAO}"/></svg>` : '';
  const lerApoio = async () => { apoio = new Set(((await sb.rpc('clubi_apoiadores')).data || []).map(p => p.user_id)); };
  const partilharTexto = async (text, b) => { const d = { text, url: location.origin + '/clubi/entrar/' }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.text + ' ' + d.url); b.textContent = 'Copiado'; } } catch {} };
  const ICO = {
    apoiadores: 'M12 20s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.2-8 11-8 11z',
    inicio: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', newsletter: 'M4 5h16v14H4zM4 7l8 6 8-6', leitura: 'M3 5h7a2 2 0 0 1 2 2v13a3 3 0 0 0-3-2H3zM21 5h-7a2 2 0 0 0-2 2v13a3 3 0 0 1 3-2h6z',
    lancamentos: 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6M12 9V5M12 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3M9.5 13.5L5 17.5M3.8 17a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3M14.5 13.5l4.5 4M20.2 17a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3', podcast: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3', sino: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', calendario: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', youtube: 'M3 6h18v12H3zm7 3v6l5-3z', regras: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', termos: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7', site: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18-3-3-3-15 0-18', email: 'M4 5h16v14H4zM4 7l8 6 8-6', sair: 'M10 4H4v16h6M14 8l4 4-4 4M18 12H9', palavroes: 'M4 9v6h4l6 5V4L8 9zM17 9a4 4 0 0 1 0 6M19.5 6a8 8 0 0 1 0 12', apoiar: 'M2 10v9M2 11c3-1 4.5 0 6 2.5 1 1.5 2 2 3.500 2H14a1.600 1.600 0 0 0 0-3.200h-3.500M14 15.500l4.500-3.800c1.700-1.200 3.500.6 2.2 2.200L16 19.500c-1 1.200-2.500 1.700-4 1.500L2 18M14.500 9.500l-3-2.900a2 2 0 0 1 3-2.6 2 2 0 0 1 3 2.6z', perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-7 16-7 16 0'
  };
  const icone = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`;
  const MENU = [['inicio', 'Início'], ['palavroes', 'Palavrões'], ['leitura', 'Leitura'], ['lancamentos', 'Projectos'], ['apoiar', 'Apoiar']];
  const ESPERA = '<div role="status" aria-label="A carregar"><i class="c-osso t"></i><i class="c-osso"></i><i class="c-osso"></i></div>';
  let eu = null, membro = null, admin = false, acesso = false, config = {}, yt = null, avisos = [];

  const q = async p => { const r = await p; if (r.error) throw r.error; return r.data || []; };
  const data = (d, hora) => d ? new Date(String(d).length === 10 ? d + 'T12:00' : d).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', ...(hora ? { hour: '2-digit', minute: '2-digit' } : {}) }) : '';
  const vazio = t => `<div class="c-cartao c-muted">${t}</div>`;
  const img = (u, cls) => url(u) ? `<img class="${cls}" src="${url(u)}" alt="" loading="lazy">` : '';
  const ERROS = { ja_votou: 'Já votaste nesta votação.', votacao_fechada: 'A votação está fechada.', so_angola: 'A presença física é só para membros em Angola.', sem_presenca: 'Este encontro já não aceita confirmações.', sem_acesso: 'O teu acesso não está activo.', apoio_inactivo: 'As contribuições ainda não estão activas.', valor: 'Confirma o valor, a moeda e o país.', limite: 'Já registaste vários apoios hoje.' };
  const dizer = e => { const m = String(e?.message || e); const n = document.createElement('p'); n.className = 'c-erro'; n.setAttribute('role', 'alert'); n.textContent = Object.entries(ERROS).find(([k]) => m.includes(k))?.[1] || 'Não foi possível. Tenta outra vez.'; (document.getElementById('vista') || app).prepend(n); n.scrollIntoView({ block: 'center' }); setTimeout(() => n.remove(), 6000); console.error(e); };
  const tentar = async fn => { try { await fn(); } catch (e) { dizer(e); } };
  const ir = (rota, substituir) => { history[substituir ? 'replaceState' : 'pushState']({}, '', BASE + (rota === 'inicio' ? '/' : '/' + rota)); desenhar(); window.scrollTo(0, 0); };

  /* ---------- Entrada ---------- */
  function ecraEntrada(msg) {
    app.innerHTML = `<main class="c-login"><div class="c-login-caixa"><h1>CLUBI<span style="color:var(--c-amarelo)">.</span></h1>
      <form id="f"><label>E-mail<input name="email" type="email" required autocomplete="username"></label><label>Palavra-passe<input name="pass" type="password" required autocomplete="current-password"></label>
      <p class="c-erro" id="m" ${msg ? '' : 'hidden'}>${esc(msg || '')}</p><button class="c-btn">Entrar</button></form>
      <p><button type="button" class="c-texto" id="esq" hidden>Esqueci-me da minha senha</button></p><p><a href="/clubi/entrar/">Quero fazer parte</a></p></div></main>`;
    const f = document.getElementById('f'), m = document.getElementById('m'), esq = document.getElementById('esq'), aviso = t => { m.textContent = t; m.hidden = false; };
    if (msg) esq.hidden = false;
    f.onsubmit = async e => { e.preventDefault(); const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.pass.value }); if (error) { esq.hidden = false; return aviso('E-mail ou palavra-passe incorrectos.'); } await sb.rpc('libertar_sessao', { p_todas: true }); arrancar(); };
    esq.onclick = async () => { if (!f.email.reportValidity()) return; esq.disabled = true; const r = await fetch('/api/clubi/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ forma: 'senha', email: f.email.value }) }).then(x => x.json()).catch(() => null); esq.disabled = false; aviso(r?.ok ? 'Se este e-mail tiver conta, enviámos a ligação para actualizares a senha.' : r?.error || 'Sem ligação.'); };
  }
  function ecraPalavraPasse() {
    app.innerHTML = `<main class="c-wrap"><h1>Cria a tua palavra-passe</h1><form id="f"><label>Palavra-passe (8 ou mais)<input name="pass" type="password" minlength="8" required autocomplete="new-password"></label><p class="c-erro" id="m" hidden></p><button class="c-btn">Guardar</button></form></main>`;
    const f = document.getElementById('f');
    f.onsubmit = async e => { e.preventDefault(); const { error } = await sb.auth.updateUser({ password: f.pass.value, data: { password_set: true } }); if (error) { const m = document.getElementById('m'); m.textContent = error.code === 'same_password' ? 'Essa já era a tua palavra-passe. Escolhe outra.' : 'Não foi possível guardar: ' + error.message; m.hidden = false; return; } arrancar(); };
  }

  async function arrancar() {
    const { data: s } = await sb.auth.getSession();
    if (!s.session) return ecraEntrada(/error_code=/.test(chegada) ? 'Essa ligação expirou. Pede outra.' : '');
    eu = s.session.user;
    const concl = await sb.rpc('clubi_concluir');
    if (concl.error) { app.innerHTML = '<main class="c-wrap"><h1>Volta já a seguir</h1><p>Não conseguimos abrir o CLUBI agora.</p><button class="c-btn" id="outra">Tentar de novo</button></main>'; document.getElementById('outra').onclick = () => { app.innerHTML = `<main class="c-wrap">${ESPERA}</main>`; arrancar(); }; return; }
    if (eu.user_metadata?.password_set === false || novaSenha) { novaSenha = false; return ecraPalavraPasse(); }
    admin = !!(await sb.from('admins').select('user_id').eq('user_id', eu.id)).data?.length;
    membro = (await sb.from('clubi_membros').select('*').eq('user_id', eu.id).maybeSingle()).data;
    yt = (await sb.from('clubi_youtube').select('*').eq('user_id', eu.id).maybeSingle()).data;
    acesso = !!(await sb.rpc('clubi_ok')).data;
    config = (await sb.rpc('clubi_publico')).data || {};
    await lerApoio();
    avisos = membro ? (await sb.from('clubi_notificacoes').select('*').eq('user_id', eu.id).order('criado', { ascending: false }).limit(50)).data || [] : [];
    if (!membro && !admin) {
      const motivo = concl.data?.ok === false ? ({ sem_vagas: 'As vagas esgotaram antes de confirmares.', convite_invalido: 'O convite deixou de ser válido.', canal_usado: 'Esse canal já está associado a outra conta.' })[concl.data.erro] : '';
      app.innerHTML = `<main class="c-wrap"><h1>Ainda não és membro</h1>${motivo ? `<p class="c-erro">${motivo}</p>` : ''}<p>Entraste como ${esc(eu.email)}.</p><a class="c-btn" href="/clubi/entrar/">Pedir entrada</a> <button class="c-btn fio" id="sair">Sair</button></main>`;
      document.getElementById('sair').onclick = sair; return;
    }
    let apoiar = false; try { apoiar = !!localStorage.getItem('clubi_apoiar'); localStorage.removeItem('clubi_apoiar'); } catch {}
    if (concl.data?.novo) { history.replaceState({}, '', BASE + '/'); desenhar(true); if (apoiar) ir('apoiar'); return; }
    desenhar();
  }
  const sair = async () => { await sb.auth.signOut({ scope: 'local' }); location.href = '/clubi/'; };

  /* ---------- Moldura ---------- */
  function desenhar(boasVindas) {
    const [rota, arg] = location.pathname.slice(BASE.length).split('/').filter(Boolean);
    const sec = rota || 'inicio';
    const item = ['newsletter', 'podcast'].includes(sec) ? 'palavroes' : sec; // os dois moram em Palavrões
    if (membro?.estado === 'saiu' && !admin) return adeus(membro);
    if (!acesso && !['perfil', 'apoiar', 'ajuda'].includes(sec)) return semAcesso();
    const novos = avisos.filter(a => !a.lida).length;
    app.innerHTML = `<div class="c-cab"><div class="c-wrap c-topo"><a class="c-marca" href="${BASE}/" data-ir="inicio">CLUBI<span style="color:var(--c-amarelo)">.</span></a><div class="c-linha">
      <button class="c-bt-menu" id="menu" aria-label="Menu${novos ? `, ${novos} avisos por ler` : ''}" aria-expanded="false"><i></i>${novos ? '<em></em>' : ''}</button></div></div></div>
      <main class="c-wrap c-vista" id="vista">${ESPERA}</main>
      <nav class="c-barra" aria-label="CLUBI">${MENU.map(([k, n]) => `<button data-ir="${k}" aria-label="${n}" ${k === item ? 'aria-current="page"' : ''}>${icone(k)}<span>${n}</span></button>`).join('')}</nav>`;
    const v = document.getElementById('vista');
    document.getElementById('menu').onclick = () => abrirMenu(novos);
    const vistas = { ajuda: () => vAjuda(v), palavroes: () => vPalavroes(v, 'podcast'), inicio: () => vInicio(v, boasVindas), newsletter: () => arg ? vPost(v, arg) : vPalavroes(v, 'newsletter'), leitura: () => vLeitura(v), lancamentos: () => vLancamentos(v), podcast: () => vPalavroes(v, 'podcast'), calendario: () => vCalendario(v), apoiadores: () => vApoiadores(v), notificacoes: () => vAvisos(v), perfil: () => vPerfil(v), apoiar: () => vApoiar(v), regras: () => { v.innerHTML = `<h1>Regras</h1><ol>${linhas(config.regras).map(r => `<li>${esc(r)}</li>`).join('')}</ol>`; } };
    tentar(vistas[sec] || vistas.inicio);
  }
  // Menu: o que não está na barra, incluindo os Termos e o site.
  function janela(cls, html) {
    const d = document.createElement('dialog'); d.className = cls; d.innerHTML = html;
    d.onclose = () => d.remove(); d.onclick = e => { if (e.target === d || e.target.closest('[data-fechar],[data-ir],a')) d.close(); };
    app.append(d); d.showModal(); return d;
  }
  // Menu pequeno, com o desenho da Jornada.
  function abrirMenu(novos) {
    const bt = document.getElementById('menu'), aberto = document.getElementById('c-menu');
    if (aberto) return aberto.fechar();
    const item = (k, t, attr) => `<button ${attr}>${icone(k)}<span>${t}</span></button>`;
    const m = document.createElement('nav'); m.id = 'c-menu'; m.className = 'c-menu'; m.setAttribute('aria-label', 'Menu');
    m.innerHTML = item('perfil', 'Minha conta', 'data-ir="perfil"') + item('sino', 'Avisos' + (novos ? ` (${novos})` : ''), 'data-ir="notificacoes"') + item('calendario', 'Calendário', 'data-ir="calendario"')
      + item('apoiadores', 'Apoiadores', 'data-ir="apoiadores"') + item('regras', 'Regras', 'data-ir="regras"') + item('sino', 'Ajuda', 'data-ir="ajuda"') + item('termos', 'Termos e serviços', 'data-termos') + `<a href="/">${icone('site')}<span>Site</span></a><a href="mailto:apoio@xirimbimbi.com">${icone('email')}<span>E-mail</span></a>` + item('sair', 'Sair', 'data-sair');
    bt.parentElement.append(m); bt.setAttribute('aria-expanded', 'true');
    const fora = e => { if (!m.contains(e.target) && !bt.contains(e.target)) m.fechar(); };
    m.fechar = () => { m.remove(); bt.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', fora); };
    document.addEventListener('click', fora);
    m.addEventListener('click', e => { if (!e.target.closest('button,a')) return; setTimeout(m.fechar); });
    m.querySelector('[data-sair]').onclick = sair;
    m.querySelector('[data-termos]').onclick = () => janela('c-termos', `<h2>Termos e serviços</h2>${window.SITE_TERMS || ''}<p><button class="c-btn mini" data-fechar>Fechar</button></p>`);
  }
  // Palavrões: podcast e newsletter lado a lado; desliza ou toca. O áudio continua ao trocar.
  async function vPalavroes(v, inicial) {
    const nomes = ['podcast', 'newsletter'];
    v.innerHTML = `<h1 class="pv-logo"><small>Palavrões by</small><b>Xirimbimbi</b></h1>
      <div class="pv-troca" role="tablist"><i></i>${nomes.map(k => `<button role="tab" data-pv="${k}">${k === 'podcast' ? 'Podcast' : 'Newsletter'}</button>`).join('')}</div>
      <div class="pv">${nomes.map(k => `<section data-painel="${k}">${ESPERA}</section>`).join('')}</div>`;
    const area = v.querySelector('.pv'), troca = v.querySelector('.pv-troca');
    let actual;
    const mostrar = k => {
      if (k === actual) return;
      const dir = k === 'newsletter' ? 'dir' : 'esq';
      troca.classList.toggle('segundo', k === 'newsletter');
      troca.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.pv === k));
      area.querySelectorAll('[data-painel]').forEach(p => { p.hidden = p.dataset.painel !== k; p.className = actual ? dir : ''; });
      if (actual) history.replaceState({}, '', BASE + '/' + k);
      actual = k;
    };
    mostrar(inicial);
    troca.onclick = e => { const b = e.target.closest('[data-pv]'); if (b) mostrar(b.dataset.pv); };
    let x, y;
    area.ontouchstart = e => { x = e.target.closest('input,textarea,audio,iframe') ? null : e.touches[0].clientX; y = e.touches[0].clientY; };
    area.ontouchend = e => { if (x == null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) mostrar(dx < 0 ? 'newsletter' : 'podcast'); };
    await Promise.all([vPodcast(area.querySelector('[data-painel=podcast]')), vNewsletter(area.querySelector('[data-painel=newsletter]'))]);
  }
  // Capas escolhidas no painel (CLUBI > Capas).
  const estante = () => { const c = config.capas || {}, l = [['livro', 'Livro'], ['disco', 'Álbum'], ['filme', 'Filme'], ['serie', 'Série']].filter(([k]) => url(c[k])); return l.length ? `<div class="c-estante">${l.map(([k, n]) => `<figure><img src="${url(c[k])}" alt="${n}" loading="lazy"><figcaption>${n}</figcaption></figure>`).join('')}</div>` : ''; };

  function semAcesso() {
    const porque = membro?.estado === 'suspenso' ? 'A tua participação está suspensa.' : membro?.estado === 'banido' ? 'O teu acesso ao CLUBI foi fechado.' : membro?.estado === 'removido' ? 'Já não fazes parte do CLUBI.'
      : yt && ['por_validar', 'pendente'].includes(yt.estado) ? 'A tua adesão ao YouTube está por validar. A equipa confirma o teu canal antes de abrir o acesso.' : 'A adesão ao YouTube que te dava acesso não está activa.';
    app.innerHTML = `<main class="c-wrap"><div class="c-topo"><a class="c-marca" href="/">XIRIMBIMBI</a></div><h1>Acesso ainda fechado</h1><p>${porque}</p>${yt ? `<p class="c-muted">Canal: ${esc(yt.canal)}</p>` : ''}<button class="c-btn fio" data-ir="ajuda">Falar com a equipa</button> <button class="c-btn" data-ir="perfil">O meu perfil</button> <a class="c-btn fio" href="/clubi/entrar/">Outra forma de entrada</a></main>`;
  }

  /* ---------- Calendário e encontros ---------- */
  async function agenda() {
    const [ev, vot, lan] = await Promise.all([q(sb.from('clubi_eventos').select('*').neq('estado', 'rascunho').order('inicio')), q(sb.from('clubi_votacoes').select('id,titulo,abre_em,fecha_em').neq('estado', 'rascunho')), q(sb.from('clubi_lancamentos').select('id,titulo,data').eq('publicado', true).not('data', 'is', null))]);
    return [...ev.map(e => ({ ...e, quando: e.inicio })),
      ...vot.flatMap(x => [{ titulo: 'Abre: ' + x.titulo, quando: x.abre_em, rota: 'leitura' }, { titulo: 'Encerra: ' + x.titulo, quando: x.fecha_em, rota: 'leitura' }]),
      ...lan.map(x => ({ titulo: 'Lançamento: ' + x.titulo, quando: x.data + 'T12:00', rota: 'lancamentos' }))].sort((a, b) => new Date(a.quando) - new Date(b.quando));
  }
  function cartaoEvento(e, minha, total) {
    if (!e.tipo) return `<div class="c-cartao"><span class="c-muted">${data(e.quando)}</span><h3>${esc(e.titulo)}</h3><button class="c-accao" data-ir="${e.rota}">Ver</button></div>`;
    const futuro = new Date(e.inicio) > new Date(), fisico = e.tipo === 'encontro' && ['presencial', 'hibrido'].includes(e.modalidade), vai = minha === 'confirmada';
    let presenca = '';
    if (e.estado === 'publicado' && fisico && futuro) presenca = membro?.em_angola ? `<p><button class="c-btn mini ${vai ? 'fio' : ''}" data-presenca="${esc(e.id)}" data-vai="${vai ? '' : '1'}">${vai ? 'Cancelar presença' : 'Confirmar presença'}</button></p><p class="c-muted">${total || 0} confirmados</p>` : '<p class="c-muted">A presença física é para membros em Angola.</p>';
    return `<article class="c-cartao">${img(e.imagem_url, 'c-banner')}<span class="c-tag">${e.estado === 'cancelado' ? 'Cancelado' : esc({ encontro: 'Encontro', cultural: 'Evento cultural', trimestre: 'Trimestre', newsletter: 'Newsletter', lancamento: 'Lançamento' }[e.tipo])}</span>
      <h3>${esc(e.titulo)}</h3><p class="c-muted">${new Date(e.inicio).toLocaleString('pt-PT', { dateStyle: 'long', timeStyle: 'short', timeZone: e.fuso || 'Africa/Luanda' })} (${esc(e.fuso)})${e.tipo === 'encontro' ? ', ' + esc(e.modalidade) : ''}</p>
      ${e.localizacao ? `<p>${esc(e.localizacao)}</p>` : ''}${paras(e.descricao)}${paras(e.info)}${url(e.link_online) && e.estado === 'publicado' ? `<p><a href="${url(e.link_online)}" target="_blank" rel="noopener">Acompanhar online</a></p>` : ''}${presenca}${lugar(e.id, e.titulo)}</article>`;
  }
  async function cartoesEventos(lista) {
    const ids = lista.filter(e => e.tipo === 'encontro').map(e => e.id);
    const minhas = ids.length ? await q(sb.from('clubi_presencas').select('evento_id,estado').eq('user_id', eu.id).in('evento_id', ids)) : [];
    const totais = Object.fromEntries(await Promise.all(ids.map(async id => [id, (await sb.rpc('clubi_total_presencas', { p_evento: id })).data])));
    return lista.map(e => cartaoEvento(e, minhas.find(m => m.evento_id === e.id)?.estado, totais[e.id])).join('');
  }
  let mes = new Date(), dia = null, modo = 'lista';
  async function vCalendario(v) {
    const tudo = await agenda(), chave = d => new Date(d).toDateString();
    let corpo;
    if (modo === 'mes') {
      const a = mes.getFullYear(), m = mes.getMonth(), ini = (new Date(a, m, 1).getDay() + 6) % 7, n = new Date(a, m + 1, 0).getDate(), com = new Set(tudo.map(x => chave(x.quando)));
      const dias = Array.from({ length: n }, (_, i) => { const d = new Date(a, m, i + 1), k = chave(d); return com.has(k) ? `<button class="tem ${k === chave(new Date()) ? 'hoje' : ''}" data-dia="${k}">${i + 1}</button>` : `<span class="${k === chave(new Date()) ? 'hoje' : ''}">${i + 1}</span>`; });
      const escolhidos = tudo.filter(x => dia ? chave(x.quando) === dia : new Date(x.quando).getMonth() === m && new Date(x.quando).getFullYear() === a);
      corpo = `<div class="c-linha" style="justify-content:space-between"><button class="c-ic" data-mes="-1" aria-label="Mês anterior">‹</button><h3>${mes.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })}</h3><button class="c-ic" data-mes="1" aria-label="Mês seguinte">›</button></div><div class="c-mes">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(x => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(ini)}${dias.join('')}</div>${await cartoesEventos(escolhidos) || vazio('Nada marcado.')}`;
    } else {
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
      corpo = await cartoesEventos(tudo.filter(x => new Date(x.quando) >= hoje)) || vazio('Ainda não há datas marcadas.');
    }
    v.innerHTML = `<h1>Calendário</h1><div class="c-linha" style="margin-bottom:14px">${[['lista', 'Lista'], ['mes', 'Mês']].map(([k, n]) => `<button class="c-btn mini ${modo === k ? '' : 'fio'}" data-modo="${k}">${n}</button>`).join('')}</div>${corpo}`;
    comentarios(v);
    v.onclick = e => { const b = e.target.closest('[data-modo],[data-mes],[data-dia]'); if (!b) return; if (b.dataset.modo) { modo = b.dataset.modo; dia = null; } else if (b.dataset.mes) { mes = new Date(mes.getFullYear(), mes.getMonth() + Number(b.dataset.mes), 1); dia = null; } else dia = b.dataset.dia; tentar(() => vCalendario(v)); };
  }

  /* ---------- Início: o que está a acontecer no CLUBI ---------- */
  async function vInicio(v, boasVindas) {
    const agora = new Date(), iso = agora.toISOString();
    const ler = p => q(p).catch(e => { console.error(e); return []; }); // uma área em falta não apaga o feed
    const [evs, vots, ops, meus, posts, eps, lans, excl, foto] = await Promise.all([
      ler(sb.from('clubi_eventos').select('*').eq('estado', 'publicado').order('inicio')),
      ler(sb.from('clubi_votacoes').select('*').neq('estado', 'rascunho').order('abre_em', { ascending: false })),
      ler(sb.from('clubi_opcoes').select('*').order('ordem')),
      ler(sb.from('clubi_votos').select('votacao_id,opcao_id').eq('user_id', eu.id)),
      ler(sb.from('clubi_posts').select('id,titulo,imagem_url,publicar_em').eq('estado', 'publicado').lte('publicar_em', iso).order('publicar_em', { ascending: false }).limit(3)),
      ler(sb.from('clubi_episodios').select('id,titulo,capa_url,data').eq('publicado', true).order('data', { ascending: false }).limit(3)),
      ler(sb.from('clubi_lancamentos').select('id,titulo,capa_url,data').eq('publicado', true).order('data', { ascending: false }).limit(3)),
      ler(sb.from('clubi_exclusivos').select('id,titulo,texto,capa_url,link,data').eq('publicado', true).order('data', { ascending: false }).limit(3)),
      sb.rpc('clubi_foto').then(r => typeof r.data === 'string' ? url(r.data) : '', () => '')]);
    // Capa como na Jornada: fotografia (Painel > CLUBI > Configurações) e saudação.
    const capa = (foto || '/assets/images/xirimbimbi-retrato.jpg').replace(/["\\()]/g, '');
    const item = (etiqueta, titulo, corpo, cls = '') => `<article class="c-cartao c-feed ${cls}"><span class="c-tag">${etiqueta}</span><h3>${esc(titulo)}</h3>${corpo}</article>`;
    const vai = (rota, texto) => `<button type="button" class="c-btn mini" data-ir="${esc(rota)}">${texto}</button>`;
    const hora = d => new Date(d).toLocaleString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    const fim = e => new Date(e.fim || new Date(e.inicio).getTime() + 2 * 36e5);
    const online = e => url(e.link_online) ? `<a class="c-btn mini" href="${url(e.link_online)}" target="_blank" rel="noopener">Entrar agora</a>` : vai('calendario', 'Ver');
    const aoVivo = evs.filter(e => new Date(e.inicio) <= agora && fim(e) >= agora).map(e => item('A decorrer agora', e.titulo, `${paras(e.descricao)}${online(e)}`, 'vivo'));
    const emVoto = vots.filter(aberta), votos = await contagem(emVoto);
    const abertas = emVoto.map(x => {
      const meu = meus.find(m => m.votacao_id === x.id)?.opcao_id, lista = ops.filter(o => o.votacao_id === x.id), total = lista.reduce((t, o) => t + (votos[o.id] || 0), 0);
      return item('Votação aberta', x.titulo, `<p class="c-muted">${prazo(x)}</p>${lista.map(o => `<div class="c-voto">${url(o.capa_url) ? `<img src="${url(o.capa_url)}" alt="" loading="lazy">` : ''}<span><b>${esc(o.titulo)}</b><small>${esc(o.autor)}</small><small>${votos[o.id] || 0} ${votos[o.id] === 1 ? 'voto' : 'votos'}, ${total ? Math.round((votos[o.id] || 0) * 100 / total) : 0}%</small></span>${meu ? (meu === o.id ? '<em>O teu voto</em>' : '') : `<button type="button" class="c-btn mini" data-voto="${esc(o.id)}">Votar</button>`}</div>`).join('')}${vai('leitura', 'Ver indicações')}`);
    });
    const escolha = vots.find(x => x.tipo === 'livro' && x.resultado_publicado), livro = escolha && ops.find(o => o.id === escolha.vencedor_id);
    const lendo = livro ? [item('Estamos a ler', livro.titulo, `${img(livro.capa_url, 'c-capa')}<p>${esc(livro.autor)}</p>${vai('leitura', 'Conversar sobre o livro')}`)] : [];
    const proximos = evs.filter(e => new Date(e.inicio) > agora).slice(0, 3).map(e => item(e.tipo === 'encontro' ? (e.modalidade === 'online' ? 'Reunião online' : 'Encontro') : 'Marcado', e.titulo, `<p class="c-muted">${esc(hora(e.inicio))}</p>${vai('calendario', 'Ver no calendário')}`));
    const novidades = [
      ...posts.map(p => ({ q: p.publicar_em, h: item('Newsletter', p.titulo, `${img(p.imagem_url, 'c-banner')}${vai('newsletter/' + p.id, 'Ler')}`) })),
      ...eps.map(p => ({ q: p.data, h: item('Podcast', p.titulo, `${img(p.capa_url, 'c-banner')}${vai('podcast', 'Ouvir')}`) })),
      ...lans.map(p => ({ q: p.data, h: item('Projecto', p.titulo, `${img(p.capa_url, 'c-capa')}${vai('lancamentos', 'Ver')}`) })),
      ...excl.map(p => ({ q: p.data, h: item('Novidade', p.titulo, `${img(p.capa_url, 'c-banner')}${paras(p.texto)}${url(p.link) ? `<a class="c-btn mini" href="${url(p.link)}" target="_blank" rel="noopener">Abrir</a>` : ''}`) }))
    ].sort((a, b) => new Date(b.q || 0) - new Date(a.q || 0)).slice(0, 6).map(x => x.h);
    const feed = [...aoVivo, ...abertas, ...lendo, ...proximos, ...novidades];
    v.innerHTML = `<section class="c-ola" style="--foto:url('${esc(capa)}')"><h1>Olá, ${esc(membro?.nome?.trim().split(/\s+/)[0] || 'membro')}.</h1><p>Isto é o que está a acontecer no CLUBI.</p></section>
      ${boasVindas ? '<div class="c-cartao"><h2>Bem-vindo ao CLUBI</h2><p>A tua entrada está feita. Completa o perfil quando quiseres.</p><button class="c-btn mini" data-ir="perfil">Abrir o perfil</button></div>' : ''}
      ${feed.join('') || vazio('Ainda não há nada a acontecer. As votações, os encontros e as novidades aparecem aqui.')}
      <p><button class="c-btn mini" id="convidar">Convidar alguém</button></p>`;
    v.onclick = e => { const b = e.target.closest('[data-voto]'); if (!b) return; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmar voto'; return; } b.disabled = true; tentar(async () => { await q(sb.rpc('clubi_votar', { p_opcao: b.dataset.voto })); await vInicio(v); }); };
  }

  app.addEventListener('click', async e => { const b = e.target.closest('#convidar'); if (!b) return; const d = { title: 'CLUBI', url: location.origin + '/clubi/entrar/' }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); b.textContent = 'Ligação copiada'; } } catch {} });

  /* ---------- Newsletter ---------- */
  async function vNewsletter(v) {
    const posts = await q(sb.from('clubi_posts').select('id,titulo,imagem_url,assinatura,publicar_em').eq('estado', 'publicado').lte('publicar_em', new Date().toISOString()).order('publicar_em', { ascending: false }));
    v.innerHTML = `${posts.map(p => `<article class="c-cartao" data-post="${esc(p.id)}" role="button" tabindex="0">${img(p.imagem_url, 'c-banner')}<h3>${esc(p.titulo)}</h3><span class="c-muted">${esc(p.assinatura)}, ${data(p.publicar_em)}</span></article>`).join('') || vazio('A primeira carta ainda não saiu.')}`;
  }
  async function vPost(v, id) {
    const p = (await q(sb.from('clubi_posts').select('*').eq('id', id)))[0];
    if (!p) { v.innerHTML = vazio('Esta publicação não está disponível.'); return; }
    const gostos = await q(sb.from('clubi_gostos').select('user_id').eq('post_id', id));
    const meu = gostos.some(g => g.user_id === eu.id);
    v.innerHTML = `<button class="c-accao" data-ir="newsletter">‹ Arquivo</button><article>${img(p.imagem_url, 'c-banner')}<h1>${esc(p.titulo)}</h1><p class="c-muted">${esc(p.assinatura)}, ${data(p.publicar_em)}</p><div class="c-carta">${paras(p.conteudo)}</div></article>
      <div class="yc-ac c-reagir"><button type="button" id="gosto" class="${meu ? 'on' : ''}" aria-pressed="${meu}" aria-label="${meu ? 'Retirar gosto' : 'Gostar'}"><svg viewBox="0 0 24 24"><path d="M7 11v9H4v-9zm0 0 4-8c2 0 3 1 2.5 3L13 9h6c1.500 0 2 1 1.700 2.500l-1.500 7c-.3 1-1 1.500-2 1.500H7"/></svg>${gostos.length || ''}</button><button type="button" id="partilhar" aria-label="Partilhar"><svg viewBox="0 0 24 24"><path d="M14 5l7 7-7 7v-4C8 15 5 17 3 20c1-7 5-10 11-11z"/></svg>Partilhar</button></div>
      <div id="comentarios"></div>`;
    document.getElementById('gosto').onclick = () => tentar(async () => { await q(meu ? sb.from('clubi_gostos').delete().eq('post_id', id).eq('user_id', eu.id) : sb.from('clubi_gostos').insert({ post_id: id })); await vPost(v, id); });
    // A prévia pública leva só o título: o texto da carta fica para os membros.
    document.getElementById('partilhar').onclick = () => window.XiriPartilhar('CLUBI: carta', p.titulo, 'Uma carta do CLUBI.');
    v.onclick = null;
    document.getElementById('comentarios').innerHTML = lugar(id, p.titulo);
    comentarios(v);
  }

  /* ---------- Indicações do trimestre: eu indico no painel, os membros votam ---------- */
  const TIPOS = [['livro', 'Livro'], ['album', 'Álbum'], ['filme', 'Filme'], ['serie', 'Série']];
  const aberta = x => x.estado === 'aberta' && new Date(x.abre_em) <= new Date() && new Date(x.fecha_em) >= new Date();
  const contagem = async vots => Object.fromEntries((await Promise.all(vots.map(async x => (await sb.rpc('clubi_resultados', { p_votacao: x.id })).data || []))).flat().map(r => [r.opcao_id, Number(r.votos)]));
  const prazo = x => { if (!aberta(x)) return new Date(x.abre_em) > new Date() && x.estado === 'aberta' ? `Abre a ${data(x.abre_em, true)}.` : 'Votação encerrada.'; const d = Math.ceil((new Date(x.fecha_em) - new Date()) / 864e5); return `Vota até ${data(x.fecha_em, true)} (${d <= 1 ? 'último dia' : `faltam ${d} dias`}).`; };
  function indicacao(o, x, ops, meu, votos) {
    const total = ops.reduce((t, y) => t + (votos[y.id] || 0), 0), n = votos[o.id] || 0, pc = total ? Math.round(n * 100 / total) : 0;
    const marca = x.vencedor_id === o.id && x.resultado_publicado ? '<span class="c-tag">Escolhido</span>' : meu === o.id ? '<span class="c-tag">O teu voto</span>' : '';
    return `<article class="c-cartao c-ind">${url(o.capa_url) ? `<img class="c-ind-capa ${x.tipo === 'album' ? 'quadrada' : ''}" src="${url(o.capa_url)}" alt="" loading="lazy">` : ''}${marca}<h3>${esc(o.titulo)}</h3><p>${esc(o.autor)}</p>${o.descricao ? `<p class="c-muted">${esc(o.descricao)}</p>` : ''}
      <div class="c-pc"><i style="width:${pc}%"></i></div><p class="c-pc-n"><b>${n} ${n === 1 ? 'voto' : 'votos'}</b><span>${pc}%</span></p>
      ${aberta(x) && !meu ? `<button type="button" class="c-btn mini" data-voto="${esc(o.id)}">Votar</button>` : ''}</article>`;
  }
  async function vLeitura(v) {
    const [vots, ops, meus] = await Promise.all([q(sb.from('clubi_votacoes').select('*').neq('estado', 'rascunho').order('abre_em', { ascending: false })), q(sb.from('clubi_opcoes').select('*').order('ordem')), q(sb.from('clubi_votos').select('votacao_id,opcao_id').eq('user_id', eu.id))]);
    const votos = await contagem(vots);
    const carrossel = x => {
      const lista = ops.filter(o => o.votacao_id === x.id), meu = meus.find(m => m.votacao_id === x.id)?.opcao_id;
      return `<section class="c-tri"><h2>${TIPOS.find(t => t[0] === x.tipo)?.[1] || ''}</h2><p class="c-muted">${x.descricao ? esc(x.descricao) + ' ' : ''}${prazo(x)}</p>
        <div class="c-carrossel">${lista.map(o => indicacao(o, x, lista, meu, votos)).join('') || vazio('As indicações ainda não foram publicadas.')}</div>${lugar(x.id, x.titulo)}</section>`;
    };
    const trimestres = [...new Set(vots.map(x => x.trimestre))];
    const bloco = t => TIPOS.map(([k]) => vots.filter(x => x.trimestre === t && x.tipo === k).map(carrossel).join('')).join('');
    v.innerHTML = `<h1>Ler, ouvir e ver</h1>${estante()}${trimestres.length ? `<p class="c-tri-nome">Indicações do trimestre: ${esc(trimestres[0])}</p>${bloco(trimestres[0])}` : vazio('As indicações do trimestre ainda não saíram.')}
      ${trimestres.slice(1).map(t => `<details class="c-antigo"><summary class="c-btn fio mini">${esc(t)}</summary>${bloco(t)}</details>`).join('')}`;
    comentarios(v);
    v.onclick = e => { const b = e.target.closest('[data-voto]'); if (!b) return; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmar voto'; return; } b.disabled = true; tentar(async () => { await q(sb.rpc('clubi_votar', { p_opcao: b.dataset.voto })); const y = scrollY; await vLeitura(v); scrollTo(0, y); }); };
  }

  /* ---------- Lançamentos, podcast, YouTube ---------- */
  async function vLancamentos(v) {
    const l = await q(sb.from('clubi_lancamentos').select('*').eq('publicado', true).order('data', { ascending: false }));
    const est = { em_preparacao: 'Em preparação', em_breve: 'Em breve', disponivel: 'Disponível', lancado: 'Lançado' };
    const cartao = x => `<article class="c-cartao">${img(x.capa_url, 'c-capa')}<span class="c-tag">${est[x.estado]}</span><h3>${esc(x.titulo)}</h3><p class="c-muted">${[x.autor, x.editora, data(x.data)].filter(Boolean).map(esc).join(', ')}</p>${paras(x.descricao)}${url(x.link) ? `<p><a href="${url(x.link)}" target="_blank" rel="noopener">Saber mais</a></p>` : ''}${x.venda_angola ? '<button class="c-btn mini" data-comprar>Comprar em Angola</button>' : ''}${lugar(x.id, x.titulo)}</article>`;
    const livro = `<article class="c-cartao c-obra livro"><a href="/livros/judas-tem-depressao/"><img src="/assets/images/judas-capa.jpg?v=23" alt="Capa do livro Judas Tem Depressão"></a>${(cfg.JUDAS_SYNOPSIS || []).slice(0, 1).map(p => `<p>${esc(p)}</p>`).join('')}<button type="button" class="c-btn mini" data-comprar>Comprar em Angola</button><a class="c-btn mini fio" data-amazon href="${url(cfg.JUDAS_AMAZON_URL)}" target="_blank" rel="noopener">Comprar na Amazon</a></article>`;
    const jornada = `<article class="c-cartao c-obra"><a href="/jornada-do-criador/"><img src="/assets/images/jornada-cartao.jpg?v=23" alt="A Jornada do Criador"></a><p>A Jornada do Criador é uma imersão criativa para quem tem ideias, mas não sabe como desenvolvê-las.</p><a class="c-btn mini" href="/jornada-do-criador/">Conhecer a jornada</a></article>`;
    const emCima = l.filter(x => x.destaque), resto = l.filter(x => !x.destaque);
    v.innerHTML = `<h1>Projectos</h1><div class="c-obras">${livro}${jornada}</div>${emCima.length ? `<h2>Em destaque</h2><div class="c-grelha">${emCima.map(cartao).join('')}</div>` : ''}${resto.length ? `<h2>Mais projectos</h2><div class="c-grelha">${resto.map(cartao).join('')}</div>` : ''}`;
    comentarios(v);
    v.onclick = e => { if (e.target.closest('[data-comprar]')) window.XiriEncomenda?.('book'); };
  }
  const episodio = e => `<article class="c-cartao">${img(e.capa_url, 'c-banner')}${e.acesso === 'youtube' ? '<span class="c-tag">Membros do YouTube</span>' : ''}<h3>${e.numero != null ? esc(e.numero) + '. ' : ''}${esc(e.titulo)}</h3><p class="c-muted">${[data(e.data), e.duracao].filter(Boolean).map(esc).join(', ')}</p>${paras(e.descricao)}${ouvir(e.audio_url)}${lugar(e.id, e.titulo)}</article>`;
  async function vPodcast(v) {
    const eps = await q(sb.from('clubi_episodios').select('*').eq('publicado', true).order('data', { ascending: false }));
    v.innerHTML = `${eps.map(episodio).join('') || vazio('Ainda não há episódios.')}`;
    comentarios(v);
  }
  /* ---------- Avisos, perfil, apoio ---------- */
  async function vAvisos(v) {
    v.innerHTML = `<h1>Avisos</h1><div class="c-cartao"><strong>Avisos neste aparelho</strong><p class="c-muted" id="ps" role="status">Chegam mesmo com o site fechado.</p><button class="c-btn mini" type="button" id="pb" hidden></button></div>${avisos.map(a => `<div class="c-cartao"><strong>${a.lida ? '' : '<span style="color:var(--c-amarelo)">● </span>'}${esc(a.titulo)}</strong><p class="c-muted">${esc(a.texto || '')}</p>${a.url?.startsWith(BASE + '/') ? `<button class="c-accao" data-ir="${esc(a.url.slice(BASE.length + 1))}">Abrir</button>` : ''}</div>`).join('') || vazio('Sem avisos.')}`;
    tentar(ligarPush);
    const novos = avisos.filter(a => !a.lida);
    if (novos.length) { const r = await sb.from('clubi_notificacoes').update({ lida: true }).eq('user_id', eu.id).eq('lida', false); if (!r.error) novos.forEach(a => { a.lida = true; }); }
  }
  // Usa o mesmo serviço da Jornada: um só registo por aparelho, para não chegarem avisos a dobrar.
  async function ligarPush() {
    const b = document.getElementById('pb'), t = document.getElementById('ps'); if (!b) return;
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { t.textContent = /iPhone|iPad/.test(navigator.userAgent) ? 'No iPhone: Partilhar, Adicionar ao ecrã principal, e abre pelo ícone.' : 'Este navegador não suporta avisos.'; return; }
    if (Notification.permission === 'denied') { t.textContent = 'Os avisos estão bloqueados. Permite-os nas definições do navegador.'; return; }
    const pede = async corpo => { const token = (await sb.auth.getSession()).data.session?.access_token; const r = await fetch('/api/push/membro', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(corpo) }); const j = await r.json(); if (!r.ok || j.erro) throw new Error(j.erro || 'push'); return j; };
    const actual = async () => (await navigator.serviceWorker.getRegistration('/jornada/sw-push.js'))?.pushManager.getSubscription();
    const ver = async () => { const s = Notification.permission === 'granted' && await actual(); b.hidden = false; b.textContent = s ? 'Desligar' : 'Ligar avisos'; t.textContent = s ? 'Ligados neste aparelho.' : 'Chegam mesmo com o site fechado.'; };
    b.onclick = async () => { b.disabled = true; try {
      const s = await actual();
      if (s && b.textContent === 'Desligar') { await pede({ sair: s.endpoint }); await s.unsubscribe(); }
      else if (await Notification.requestPermission() === 'granted') {
        const reg = await navigator.serviceWorker.register('/jornada/sw-push.js'); for (let i = 0; !reg.active && i < 50; i++) await new Promise(ok => setTimeout(ok, 100));
        const { chave } = await pede({});
        const nova = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) });
        await pede({ sub: nova.toJSON() });
      }
      await ver();
    } catch (e) { console.error(e); t.textContent = 'Não foi possível. Tenta outra vez.'; } b.disabled = false; };
    await ver();
  }
  async function fotoQuadrada(file) {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), m = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 400;
    c.getContext('2d').drawImage(b, (b.width - m) / 2, (b.height - m) / 2, m, m, 0, 0, 400, 400);
    return new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error('imagem')), 'image/jpeg', .85));
  }
  const REDES = [['instagram', 'Instagram', 'instagram.com'], ['facebook', 'Facebook', 'facebook.com'], ['tiktok', 'TikTok', 'tiktok.com'], ['linkedin', 'LinkedIn', 'linkedin.com'], ['substack', 'Substack', 'substack.com']];
  const bannerDe = id => sb.storage.from('clubi-fotos').getPublicUrl(`${id}/banner.jpg`).data.publicUrl;
  const banner = async file => { const i = await createImageBitmap(file, { imageOrientation: 'from-image' }), c = document.createElement('canvas'); c.width = 1200; c.height = 400; const k = Math.max(1200 / i.width, 400 / i.height); c.getContext('2d').drawImage(i, (1200 - i.width * k) / 2, (400 - i.height * k) / 2, i.width * k, i.height * k); return new Promise(ok => c.toBlob(ok, 'image/jpeg', .82)); };
  const area = (titulo, corpo) => `<section class="c-area"><h2>${titulo}</h2>${corpo}</section>`;
  // Como na Jornada: tocar na imagem, escolher, carregar e ajustar (arrastar e aproximar).
  function opcoes(o) {
    const d = document.createElement('dialog'); d.className = 'c-editor';
    d.innerHTML = `<h3>${o.titulo}</h3><label class="c-btn mini">Carregar imagem<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label>${o.atual ? '<a class="c-btn mini fio" target="_blank" rel="noopener">Ver</a><button type="button" class="c-btn mini fio" data-r>Remover</button>' : ''}<div hidden><canvas width="${o.w}" height="${o.h}" class="${o.redonda ? 'redonda' : ''}"></canvas><p>Arrasta para posicionar</p><input type="range" min="1" max="3" step="0.01" value="1" aria-label="Aproximar"><button type="button" class="c-btn mini" data-g>Guardar</button></div><button type="button" class="c-texto" data-x>Fechar</button>`;
    document.body.append(d); d.showModal(); d.onclose = () => d.remove();
    const $ = s => d.querySelector(s), c = $('canvas'), x = c.getContext('2d'); let img, z = 1, px = 0, py = 0, antes;
    if (o.atual) $('a').href = o.atual;
    const pintar = () => { const k = Math.max(o.w / img.width, o.h / img.height) * z, w = img.width * k, h = img.height * k; px = Math.min(0, Math.max(o.w - w, px)); py = Math.min(0, Math.max(o.h - h, py)); x.drawImage(img, px, py, w, h); };
    $('[type=file]').onchange = e => { const f = e.target.files[0]; if (f) tentar(async () => { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); $('div').hidden = false; const k = Math.max(o.w / img.width, o.h / img.height); px = (o.w - img.width * k) / 2; py = (o.h - img.height * k) / 2; pintar(); }); };
    $('[type=range]').oninput = e => { const n = Number(e.target.value), f = n / z; px = o.w / 2 - (o.w / 2 - px) * f; py = o.h / 2 - (o.h / 2 - py) * f; z = n; pintar(); };
    c.onpointerdown = e => { antes = e; c.setPointerCapture(e.pointerId); }; c.onpointerup = () => { antes = null; };
    c.onpointermove = e => { if (!antes) return; const s = o.w / c.clientWidth; px += (e.clientX - antes.clientX) * s; py += (e.clientY - antes.clientY) * s; antes = e; pintar(); };
    $('[data-g]').onclick = () => tentar(async () => { const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85)); d.close(); await o.guardar(blob); });
    if ($('[data-r]')) $('[data-r]').onclick = () => { d.close(); tentar(o.remover); };
    $('[data-x]').onclick = () => d.close();
  }
  // Contador dos apoios: sobe do zero até ao maior valor, com som.
  function contador(caixa, lista) {
    caixa.innerHTML = lista.map((r, i) => `<div class="c-conta"><p>Maior apoio em ${esc(r.moeda)}</p><b data-n>0</b><button type="button" class="c-nivel zero" data-i="${i}" aria-label="Ver o apoio a subir"><span><i></i></span></button><p class="c-muted">Total já pago: ${Number(r.total).toLocaleString('pt-PT')} · O teu: ${Number(r.meu).toLocaleString('pt-PT')}</p></div>`).join('');
    // Conversão em dólares e reais, só informativa. Sem taxas, não mostra nada.
    fetch('/api/cambio').then(r => r.ok ? r.json() : null).then(c => { if (!c?.taxas?.BRL) return; caixa.querySelectorAll('.c-conta').forEach((el, i) => { const r = lista[i], t = c.taxas[{ KZ: 'AOA', AKZ: 'AOA' }[r.moeda] || r.moeda]; if (!t) return;
      const fmt = (v, m) => (v / t * (c.taxas[m])).toLocaleString('pt-PT', { style: 'currency', currency: m });
      el.insertAdjacentHTML('beforeend', `<p class="c-cambio">Total: cerca de ${fmt(r.total, 'USD')} · ${fmt(r.total, 'BRL')}<br><a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Taxas do dia: Exchange Rate API</a></p>`); }); }).catch(() => {});
    caixa.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => {
      const r = lista[b.dataset.i], n = b.parentNode.querySelector('[data-n]'), A = window.AudioContext && new AudioContext(), ini = performance.now(); let nota = -1; b.disabled = true; b.classList.remove('zero');
      const som = f => { if (!A) return; const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.08, A.currentTime); g.gain.exponentialRampToValueAtTime(.001, A.currentTime + .12); o.connect(g).connect(A.destination); o.start(); o.stop(A.currentTime + .12); };
      const passo = t => { const k = Math.min(1, Math.max(0, (t - ini) / 1800)), v = r.maior * k; n.textContent = Math.round(v).toLocaleString('pt-PT'); b.style.setProperty('--p', k); if (Math.floor(k * 14) > nota) som(330 + 40 * (nota = Math.floor(k * 14))); if (k < 1 && n.isConnected) requestAnimationFrame(passo); else { b.disabled = false; setTimeout(() => A?.close(), 300); } };
      requestAnimationFrame(passo);
    }; });
  }
  function vPerfil(v) {
    if (!membro) { v.innerHTML = `<h1>Perfil</h1>${vazio('A conta de administrador não tem perfil de membro.')}<button class="c-btn fio" id="sair">Sair</button>`; document.getElementById('sair').onclick = sair; return; }
    const dias = diasDe(membro), atuais = String(membro.redes || '').split(/\s+/).filter(Boolean);
    const valor = dom => atuais.find(r => r.includes(dom)) || '';
    const outras = atuais.filter(r => !REDES.some(x => r === valor(x[2]))).join(' ');
    v.innerHTML = `<button type="button" class="c-banner-eu" id="b-banner" aria-label="Opções do banner"><img src="${esc(bannerDe(eu.id))}?t=${Date.now()}" alt="" onerror="this.remove()"></button>
      <button type="button" class="c-foto-eu" id="b-foto" aria-label="Opções da fotografia">${retrato(membro)}</button>
      <h1 class="c-nome-eu">${esc(membro.nome)} ${emblema(eu.id)}</h1><p class="c-muted c-centro">No clube há ${dias} ${dias === 1 ? 'dia' : 'dias'}</p>
      <nav class="c-abas">${['Sobre mim', 'Redes', 'Apoio', 'Conta'].map((n, i) => `<button type="button" data-aba="${i}">${n}</button>`).join('')}</nav><form id="fp" class="c-paineis">${area('Sobre mim', `<label>Nome<input name="nome" required maxlength="80" value="${esc(membro.nome)}"></label><label>Participo como<select name="tipo">${[['leitor', 'Leitor'], ['escritor', 'Escritor'], ['ambos', 'Leitor e escritor']].map(([k, n]) => `<option value="${k}" ${membro.tipo === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="c-btn mini">Guardar</button>`)}
      ${area('Redes e plataformas', REDES.map(([k, n, dom]) => `<label>${n}<input name="${k}" inputmode="url" placeholder="${dom}/o-teu-nome" value="${esc(valor(dom))}"></label>`).join('') + `<label>Site ou outra<input name="outra" value="${esc(outras)}"></label><button class="c-btn mini">Guardar</button>`)}
      ${area('Apoio', `${membro.estado === 'activo' ? visto('nome-apoio', membro.mostrar_apoio) : ''}${apoio.has(eu.id) ? '<p><button type="button" class="c-btn mini" id="partilhar-eu">Partilhar o meu perfil</button> <button type="button" class="c-btn mini fio" id="convidar-apoio">Convidar para apoiar</button></p>' : '<p><button type="button" class="c-btn mini" data-ir="apoiar">Apoiar o projecto</button></p>'}`)}
      ${area('Conta', `<p class="c-muted">Entrada a ${data(membro.entrou_em)}.</p><p><button type="button" class="c-btn fio mini" id="sair">Sair</button></p>${membro.estado === 'activo' ? '<p class="c-deixar"><button type="button" class="c-texto" id="deixar">Deixar de ser membro</button></p>' : ''}`)}</form>`;
    const el = id => document.getElementById(id), fp = el('fp');
    el('sair').onclick = sair;
    if (el('deixar')) el('deixar').onclick = () => tentar(despedida);
    if (el('nome-apoio')) el('nome-apoio').onchange = e => tentar(async () => { await permitir(e.target.checked); await lerApoio(); vPerfil(v); });
    if (el('partilhar-eu')) el('partilhar-eu').onclick = e => tentar(() => cartao(e.target));
    if (el('convidar-apoio')) el('convidar-apoio').onclick = e => partilharTexto(`${membro.nome} 🫶 convida-te a apoiar o CLUBI.`, e.target);
    const enviar = async (nome, blob) => { const up = await sb.storage.from('clubi-fotos').upload(`${eu.id}/${nome}`, blob, { contentType: 'image/jpeg', upsert: true }); if (up.error) throw up.error; return sb.storage.from('clubi-fotos').getPublicUrl(`${eu.id}/${nome}`).data.publicUrl; };
    const abas = [...v.querySelectorAll('[data-aba]')], marcar = i => abas.forEach((b, k) => b.setAttribute('aria-current', k === i));
    abas.forEach((b, i) => { b.onclick = () => fp.scrollTo({ left: i * fp.clientWidth, behavior: 'smooth' }); });
    fp.onscroll = () => marcar(Math.round(fp.scrollLeft / fp.clientWidth)); marcar(0);
    const gravarFoto = async foto => { await q(sb.rpc('clubi_perfil', { p_nome: membro.nome, p_tipo: membro.tipo, p_redes: membro.redes || '', p_foto: foto })); await arrancar(); };
    el('b-banner').onclick = () => opcoes({ titulo: 'Banner', atual: v.querySelector('#b-banner img')?.src, w: 1200, h: 400, guardar: async blob => { await enviar('banner.jpg', blob); vPerfil(v); }, remover: async () => { const r = await sb.storage.from('clubi-fotos').remove([`${eu.id}/banner.jpg`]); if (r.error) throw r.error; vPerfil(v); } });
    el('b-foto').onclick = () => opcoes({ titulo: 'Fotografia', atual: url(membro.foto_url) && membro.foto_url, w: 600, h: 600, redonda: true, guardar: async blob => gravarFoto(await enviar(`${Date.now()}.jpg`, blob)), remover: () => gravarFoto('') });
    fp.onsubmit = e => { e.preventDefault(); tentar(async () => {
      const redes = [...REDES.map(r => r[0]), 'outra'].map(k => fp.elements[k].value.trim()).filter(Boolean).join(' ');
      if (redes.length > 300) { alert('As ligações são longas demais. Encurta ou retira uma.'); return; }
      await q(sb.rpc('clubi_perfil', { p_nome: fp.elements.nome.value, p_tipo: fp.elements.tipo.value, p_redes: redes, p_foto: membro.foto_url || '' })); await arrancar();
    }); };
  }
  /* ---------- Saída do CLUBI ---------- */
  const primeiro = m => String(m.nome || '').trim().split(/\s+/)[0] || 'membro';
  const diasDe = m => Math.max(0, Math.floor((Date.now() - new Date(m.entrou_em || Date.now())) / 864e5));
  const retrato = m => url(m.foto_url) ? `<img class="adeus-foto" src="${url(m.foto_url)}" alt="">` : `<span class="adeus-foto" aria-hidden="true">${esc(primeiro(m).charAt(0).toUpperCase())}</span>`;
  const ecraAdeus = html => { app.innerHTML = `<main class="c-adeus"><div>${html}</div></main>`; window.scrollTo(0, 0); };
  // Só mostra o que a pessoa fez mesmo; uma consulta que falhe fica de fora.
  async function percurso() {
    const conta = async t => { const r = await sb.from(t).select('*', { count: 'exact', head: true }).eq('user_id', eu.id); return r.error ? 0 : r.count || 0; };
    const [com, votos, pres, gostos] = await Promise.all(['clubi_comentarios', 'clubi_votos', 'clubi_presencas', 'clubi_gostos'].map(conta));
    const meus = (await sb.from('clubi_votos').select('opcao_id').eq('user_id', eu.id)).data || [];
    const obras = meus.length ? (await sb.from('clubi_opcoes').select('titulo').in('id', meus.map(x => x.opcao_id))).data || [] : [];
    const ult = (await sb.from('clubi_comentarios').select('texto').eq('user_id', eu.id).order('criado', { ascending: false }).limit(1)).data?.[0];
    return { numeros: [[com, 'comentário', 'comentários'], [votos, 'voto', 'votos'], [pres, 'encontro', 'encontros'], [gostos, 'carta com o teu gosto', 'cartas com o teu gosto']].filter(x => x[0]), obras: obras.map(o => o.titulo), ultimo: ult?.texto };
  }
  async function despedida() {
    const p = await percurso(), d = diasDe(membro);
    ecraAdeus(`${retrato(membro)}<h1>Foi bom ter-te aqui até agora, ${esc(primeiro(membro))}.</h1>
      <p>Chegaste a ${data(membro.entrou_em)}${d ? ` e estiveste connosco ${d} ${d === 1 ? 'dia' : 'dias'}` : ''}.</p>
      ${p.numeros.length ? `<ul class="adeus-num">${p.numeros.map(([n, um, v]) => `<li><b>${n}</b><span>${n === 1 ? um : v}</span></li>`).join('')}</ul>` : ''}
      ${p.obras.length ? `<p>Escolheste connosco: ${p.obras.map(esc).join(', ')}.</p>` : ''}
      ${p.ultimo ? `<p class="adeus-ultimo">A última coisa que nos deixaste:<q>${esc(p.ultimo.length > 140 ? p.ultimo.slice(0, 140) + '…' : p.ultimo)}</q></p>` : ''}
      <fieldset class="adeus-porque"><legend>Queres contar-nos porquê?</legend><div>${['Falta de tempo', 'Já não me identifico', 'Esperava outra coisa', 'Avisos a mais', 'Outro motivo'].map(x => `<button type="button" data-motivo="${x}" aria-pressed="false">${x}</button>`).join('')}</div>
        <textarea id="porque" rows="3" maxlength="1000" aria-label="O teu motivo" placeholder="Se quiseres, escreve aqui"></textarea></fieldset>
      <p class="c-muted">Se saíres, o acesso ao CLUBI termina já.</p>
      <button class="c-btn" type="button" id="ficar">Quero ficar</button>
      <button class="c-texto" type="button" id="confirmar">Deixar de ser membro</button><p class="c-erro" id="m" role="alert" hidden></p>`);
    let motivo = null;
    const chips = [...app.querySelectorAll('[data-motivo]')];
    chips.forEach(b => { b.onclick = () => { motivo = motivo === b.dataset.motivo ? null : b.dataset.motivo; chips.forEach(x => x.setAttribute('aria-pressed', x.dataset.motivo === motivo)); }; });
    animar();
    document.getElementById('ficar').onclick = () => ir('perfil');
    const c = document.getElementById('confirmar');
    c.onclick = async () => {
      c.disabled = true;
      const r = await sb.rpc('clubi_sair', { p_motivo: motivo, p_texto: document.getElementById('porque').value });
      if (r.error) { c.disabled = false; const m = document.getElementById('m'); m.textContent = 'Não foi possível sair agora. Tenta outra vez.'; m.hidden = false; return; }
      membro.estado = 'saiu'; acesso = false; history.replaceState({}, '', BASE + '/'); adeus(membro);
    };
  }
  // Os números sobem do zero; respeita quem pediu menos movimento.
  function animar() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    app.querySelectorAll('.adeus-num b').forEach(n => { const fim = Number(n.textContent), ini = performance.now(); n.textContent = '0';
      const passo = t => { const k = Math.max(0, Math.min(1, (t - ini - 500) / 900)); n.textContent = Math.round(fim * k); if (k < 1 && n.isConnected) requestAnimationFrame(passo); }; requestAnimationFrame(passo); });
  }
  function adeus(m) {
    ecraAdeus(`${retrato(m)}<h1>Até um dia, ${esc(primeiro(m))}.</h1><p>Já não és membro do CLUBI. Obrigado pelo tempo, pelas leituras e pela companhia.</p><p>A porta fica aberta.</p>
      <a class="c-btn" href="/">Voltar ao site</a><a class="c-texto" href="/clubi/entrar/">Quero voltar ao CLUBI</a>`);
  }

  const visto = (id, ligado) => `<label class="c-permitir"><input type="checkbox" id="${id}" ${ligado ? 'checked' : ''}><span>Mostrar a minha foto e nome nos apoiadores</span></label>`;
  const permitir = sim => q(sb.rpc('clubi_apoio_mostrar', { p_sim: sim })).then(() => { membro.mostrar_apoio = sim; });
  async function vApoiadores(v) {
    const lista = await q(sb.rpc('clubi_apoiadores'));
    const apoiei = membro && (await sb.from('clubi_apoios').select('id').eq('user_id', eu.id).eq('estado', 'confirmado').limit(1)).data?.length;
    v.innerHTML = `<h1>Apoiadores</h1><p class="c-muted">Quem apoia o projecto e quis aparecer.</p><div id="contador"></div>${apoiei ? visto('mostrar', membro.mostrar_apoio) : ''}
      ${lista.length ? `<div class="c-mural">${lista.map((p, i) => `<button type="button" data-apoiador="${esc(p.user_id)}" style="--i:${i}">${retrato(p)}<span>${esc(p.nome)} ${emblema(p.user_id)}</span></button>`).join('')}</div>` : vazio('Ainda ninguém aparece aqui.')}
      <p><button class="c-btn mini" data-ir="apoiar">Apoiar o projecto</button></p>`;
    sb.rpc('clubi_apoio_resumo').then(r => { const el = document.getElementById('contador'); if (el && r.data?.length) contador(el, r.data); });
    const c = document.getElementById('mostrar');
    if (c) c.onchange = () => tentar(async () => { c.disabled = true; try { await permitir(c.checked); await lerApoio(); } finally { c.disabled = false; } await vApoiadores(v); });
    v.querySelectorAll('[data-apoiador]').forEach(b => { b.onclick = () => {
      const p = lista.find(x => x.user_id === b.dataset.apoiador), redes = String(p.redes || '').split(/\s+/).filter(Boolean);
      janela('c-termos c-perfil', `<img class="c-banner" src="${esc(bannerDe(p.user_id))}" alt="" onerror="this.remove()">${retrato(p)}<h2>${esc(p.nome)} ${emblema(p.user_id)}</h2><p>${{ leitor: 'Leitor', escritor: 'Escritor', ambos: 'Leitor e escritor' }[p.tipo] || ''}</p><p class="c-muted">No CLUBI desde ${data(p.desde)}</p>${redes.map(r => url(r) ? `<p><a href="${url(r)}" target="_blank" rel="noopener">${esc(r)}</a></p>` : `<p>${esc(r)}</p>`).join('')}<p><button class="c-btn mini" data-fechar>Fechar</button></p>`);
    }; });
  }

  // Ajuda e reclamações: usa a mesma tabela de apoio do site; a resposta aparece aqui e segue por e-mail.
  async function vAjuda(v) {
    const meus = await q(sb.from('journey_support_requests').select('id,subject,message,status,resposta,created_at').eq('user_id', eu.id).eq('area', 'clubi').order('created_at', { ascending: false }).limit(20));
    const E = { novo: 'Enviado', em_analise: 'Em análise', resolvido: 'Respondido', arquivado: 'Fechado' };
    v.innerHTML = `<h1>Ajuda</h1><form id="fs"><label>Assunto<input name="assunto" required minlength="3" maxlength="140"></label><label>O que se passa<textarea name="texto" rows="5" required minlength="10" maxlength="5000"></textarea></label><button class="c-btn">Enviar</button><p class="c-muted" role="status" id="fs-ok"></p></form>
      ${meus.map(x => `<article class="c-cartao"><span class="c-tag">${E[x.status] || ''}</span><h3>${esc(x.subject)}</h3><p class="c-muted">${data(x.created_at)}</p>${paras(x.message)}${x.resposta ? `<h3>Resposta</h3>${paras(x.resposta)}` : ''}</article>`).join('')}`;
    v.onclick = null;
    const f = document.getElementById('fs');
    f.onsubmit = e => { e.preventDefault(); const b = f.querySelector('button'); b.disabled = true; tentar(async () => {
      try { await q(sb.from('journey_support_requests').insert({ user_id: eu.id, email: eu.email, area: 'clubi', subject: f.elements.assunto.value.trim(), message: f.elements.texto.value.trim() })); }
      finally { b.disabled = false; }
      await vAjuda(v); document.getElementById('fs-ok').textContent = 'Enviado. A resposta aparece aqui.';
    }); };
  }

  function vApoiar(v) {
    const a = config.apoio;
    v.innerHTML = `<h1>Apoiar o CLUBI</h1><p>O apoio é voluntário. Não dá descontos, conteúdos nem privilégios, e não muda os teus direitos.</p>${!a ? vazio('As contribuições ainda não estão abertas.') : `<form id="fa">
      <fieldset class="c-escolhas"><legend>Onde estás?</legend><label><input type="radio" name="onde" value="ao" required ${membro?.em_angola ? 'checked' : ''}> Angola</label><label><input type="radio" name="onde" value="int" ${membro && !membro.em_angola ? 'checked' : ''}> Fora de Angola</label></fieldset>
      <label id="lp">País<input name="pais" value="${membro?.em_angola ? '' : esc(membro?.pais || '')}"></label><label>Valor${Number(a.minimo) > 0 ? ` (mínimo ${esc(a.minimo)})` : ''}<input name="valor" type="number" inputmode="decimal" placeholder="0" step="0.01" min="${Number(a.minimo) || 0.01}" required></label>
      <label>Moeda<select name="moeda">${String(a.moedas || 'AOA').split(',').map(x => `<option>${esc(x.trim())}</option>`).join('')}</select></label>${membro ? `<fieldset class="c-escolhas"><legend>Queres que o teu nome e foto apareçam como apoiador?</legend><label><input type="radio" name="nome_apoio" id="permito" required ${membro.mostrar_apoio ? 'checked' : ''}> Sim</label><label><input type="radio" name="nome_apoio"> Não</label><p class="c-muted">Podes mudar isto em Minha conta.</p></fieldset>` : ''}<button class="c-btn">Continuar</button></form>`} <p><button class="c-accao" data-ir="inicio">Não quero apoiar agora</button></p>`;
    const f = document.getElementById('fa'); if (!f) return;
    const ajustar = () => { const fora = f.onde.value === 'int'; document.getElementById('lp').hidden = !fora; f.pais.required = fora; if (!fora) f.moeda.value = [...f.moeda.options].find(o => o.value === 'AOA')?.value || f.moeda.value; };
    f.onchange = e => { if (e.target.name === 'onde') ajustar(); }; ajustar();
    f.onsubmit = e => { e.preventDefault(); tentar(async () => {
      const ao = f.onde.value === 'ao';
      await q(sb.rpc('clubi_apoiar', { p_valor: Number(f.valor.value), p_moeda: f.moeda.value, p_pais: ao ? 'Angola' : f.pais.value }));
      // A escolha fica guardada; só aparece depois de a equipa confirmar o apoio.
      const c = document.getElementById('permito'); if (c && c.checked !== !!membro.mostrar_apoio) await permitir(c.checked);
      const texto = ao ? a.ao : a.int, liga = ao ? a.ao_link : a.int_link;
      v.innerHTML = `<h1>Obrigado</h1>${paras(texto) || '<p>A equipa envia-te os dados de pagamento.</p>'}${url(liga) ? `<p><a class="c-btn" href="${url(liga)}" target="_blank" rel="noopener">Ir para o pagamento</a></p>` : ''}<p class="c-muted">O apoio fica registado como pendente até a equipa confirmar o pagamento.</p>`;
    }); };
  }

  /* ---------- Navegação ---------- */
  app.addEventListener('click', e => {
    const n = e.target.closest('[data-ir]'); if (n) { e.preventDefault(); ir(n.dataset.ir); return; }
    const p = e.target.closest('[data-post]'); if (p) { ir('newsletter/' + p.dataset.post); return; }
    const b = e.target.closest('[data-presenca]'); if (b) { b.disabled = true; tentar(async () => { await q(sb.rpc('clubi_presenca', { p_evento: b.dataset.presenca, p_vai: !!b.dataset.vai })); desenhar(); }); }
  });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-post]')) e.target.click(); });
  addEventListener('popstate', () => eu && desenhar());
  await arrancar();
})();
