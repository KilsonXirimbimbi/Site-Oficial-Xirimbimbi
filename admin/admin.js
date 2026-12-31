/* Painel administrativo Xirimbimbi. Só funciona com sessão de um utilizador listado em public.admins.
   A segurança real está na base de dados (RLS): este ficheiro apenas apresenta e envia pedidos. */
(function () {
  'use strict';
  const cfg = window.SITE_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const digits = s => String(s || '').replace(/[^0-9]/g, '');
  const kz = n => (n == null || n === '' ? '—' : new Intl.NumberFormat('pt-PT').format(Number(n)) + ' Kz');
  const dt = s => (s ? new Date(s).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' }) : '—');
  const num = v => (v === '' || v == null ? null : Number(v));

  // Contacto novo: ainda por tratar e criado nos últimos 7 dias.
  const eNovo = c => c.status === 'novo_lead' && Date.now() - Date.parse(c.created_at) < 7 * 864e5;
  const CONTACT_ST = [['novo_lead', 'Novo lead'], ['contactado', 'Contactado'], ['interessado', 'Interessado'], ['em_processo_de_compra', 'Em processo de compra'], ['a_aguardar_pagamento', 'A aguardar pagamento'], ['pago', 'Pago'], ['em_preparacao', 'Em preparação'], ['concluido', 'Concluído'], ['perdido', 'Perdido'], ['cancelado', 'Cancelado']];
  const ORDER_ST = [['novo', 'Novo'], ['em_processo_de_compra', 'Em processo de compra'], ['a_aguardar_pagamento', 'A aguardar pagamento'], ['pago', 'Pago'], ['em_preparacao', 'Em preparação'], ['concluido', 'Concluído'], ['cancelado', 'Cancelado']];
  const PAY_ST = [['pendente', 'Pendente'], ['referencia_enviada', 'Referência enviada'], ['pago', 'Pago'], ['reembolsado', 'Reembolsado']];
  const ENT_ST = [['active', 'Activo'], ['pending', 'Pendente'], ['suspended', 'Suspenso'], ['revoked', 'Revogado'], ['refunded', 'Reembolsado']];
  const CHANNELS = [['whatsapp', 'WhatsApp'], ['telefone', 'Telefone'], ['email', 'E-mail'], ['site', 'Site'], ['nota', 'Nota interna']];
  const DIRS = [['entrada', 'Recebida'], ['saida', 'Enviada'], ['nota', 'Nota']];
  const DELIV = [['entrega', 'Entrega'], ['levantamento', 'Levantamento'], ['digital', 'Digital (Jornada)']];
  const NAV = [
    { g: 'Hoje', items: [['alertas', 'Alertas'], ['vendas', 'Vendas'], ['agenda', 'Agenda']] },
    { g: 'A Jornada do Criador', items: [['jornada', 'Visão geral'], ['crm-jornada', 'Leads'], ['acessos', 'Membros e Acessos'], ['convites', 'Convites'], ['mestres', 'Mestres da Jornada'], ['especiais', 'Membros especiais'], ['mensagens', 'Mensagens dos membros'], ['comentarios', 'Comentários'], ['estrutura', 'Capítulos'], ['biblioteca', 'Biblioteca Criativa'], ['mapa', 'Mapa do Criador'], ['hotmart', 'Compras na Hotmart'], ['enc-jornada', 'Compras em Angola'], ['pb-jornada', 'Playbook da Jornada']] },
    { g: 'CLUBI', items: [['clubi', 'CLUBI']] },
    { g: 'Judas Tem Depressão', items: [['crm-livro', 'Leads do livro'], ['enc-livro', 'Pedidos do livro'], ['pb-livro', 'Playbook do livro']] },
    { g: 'Design', items: [['crm-design', 'Leads de design'], ['portfolio', 'Portfólio'], ['pb-design', 'Playbook de design']] },
    { g: 'Direcção criativa', items: [['crm-criativa', 'Leads de direcção criativa'], ['pb-criativa', 'Playbook de direcção criativa']] },
    { g: 'Comunicação', items: [['contactos', 'Todos os contactos'], ['crm', 'Contactos por origem'], ['envios', 'Enviar mensagens'], ['clientes', 'Clientes'], ['cupoes', 'Cupões'], ['whatsapp', 'WhatsApp'], ['playbook', 'Playbook geral']] },
    { g: 'O meu site', items: [['conteudo', 'Imagens e textos'], ['produtos', 'Produtos e preços']] },
    { g: 'Sistema', items: [['integracoes', 'Integrações'], ['diag', 'Diagnóstico'], ['historico', 'Histórico']] },
    { g: 'A minha conta', items: [['conta', 'Perfil e segurança']] }
  ];
  // Seis áreas; cada uma mostra poucos separadores e o resto fica em "Mais".
  const AREAS = [['Hoje','alertas agenda',''],['Geral','geral',''],['Pessoas','leitores contactos crm clientes','especiais'],['Vendas','vendas hotmart enc-jornada','cupoes'],['Produtos','livro amazon enc-livro crm-livro produtos','pb-livro'],['Serviços','projectos portfolio crm-criativa crm-design','pb-criativa pb-design'],['CLUBI','clubi',''],['Jornada','jornada acessos estrutura crm-jornada','convites mestres comentarios biblioteca mapa pb-jornada'],['Mensagens','mensagens envios whatsapp','playbook'],['Definições','conta integracoes conteudo','diag historico']].map(([n,a,b]) => ({ n, top: a.split(' ').filter(Boolean), mais: b.split(' ').filter(Boolean) }));
  const NOMES = { ...Object.fromEntries(NAV.flatMap(g => g.items)), alertas: 'Alertas', visao: 'Números', contactos: 'Todos', crm: 'Por origem', acessos: 'Membros', vendas: 'Vendas', hotmart: 'Hotmart', 'enc-jornada': 'Angola', produtos: 'Preços', mensagens: 'Membros', envios: 'Enviar', conteudo: 'Site', livro: 'Livro', biblioteca: 'Biblioteca', mapa: 'Mapa', jornada: 'Resumo da Jornada', conta: 'Perfil', painel: 'Indicadores' };
  // Conteúdo por área: Jornada, Site e Livro, cada uma com as suas páginas.
  const CONTEUDO = {};
  const separador = t => t === 'serie' ? 'estrutura' : ['visao', 'painel'].includes(t) ? 'vendas' : Object.keys(CONTEUDO).find(k => CONTEUDO[k].some(x => x[0] === t)) || t;
  Object.assign(NOMES, { leitores: 'Leitores', amazon: 'Amazon', projectos: 'Projectos', geral: 'Geral', estrutura: 'Capítulos', jornada: 'Visão geral', livro: 'Página do livro', 'enc-livro': 'Pedidos', 'crm-livro': 'Leads do livro', comentarios: 'Comentários' });
  const grupoDe = t => AREAS.findIndex(a => a.top.includes(t) || a.mais.includes(t));
  const ICO = ['M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', 'M4 19V5m0 14h16M8 15l3-4 3 2 5-6', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21c0-5 14-5 14 0M17 4a4 4 0 0 1 0 7m2 4c2 1 3 3 3 6', 'M4 20V10m6 10V4m6 16v-7m4 7H2', 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11', 'M4 8h16v12H4zM9 8V5h6v3', 'M8 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6m8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2 20c0-5 12-5 12 0m0-4c3-2 8 0 8 4', 'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12m4.5 10.5L20 20', 'M4 4h16v12H9l-5 4z', 'M4 7h10m4 0h2M4 17h2m4 0h10M16 4v6M8 14v6'];
  let ordKind = 'book';
  const label = (list, c) => (list.find(x => x[0] === c) || [c, c])[1];
  const pill = (list, c) => `<span class="pill ${esc(c)}">${esc(label(list, c))}</span>`;
  const opts = (list, sel, blank) => (blank ? `<option value="">${esc(blank)}</option>` : '') + list.map(([c, l]) => `<option value="${esc(c)}"${c === sel ? ' selected' : ''}>${esc(l)}</option>`).join('');

  let sb, user, tab = 'painel', tabArg = null;

  function toast(m, err) {
    const t = $('#toast'); t.textContent = m.startsWith('Lembrete') ? m : err ? (m.startsWith('Guardado') ? m : 'Não ficou feito. ' + m) : 'Xirimbimbi, ' + m.charAt(0).toLowerCase() + m.slice(1); t.className = 'on' + (err ? ' err' : '');
    clearTimeout(toast.h); toast.h = setTimeout(() => { t.className = ''; }, err ? 6000 : 2800);
  }
  setTimeout(() => window.Lembretes?.(sb, toast), 3000);
  function friendly(e) {
    const m = (e && (e.message || e.error)) || String(e);
    const vendas = m.match(/REGISTO_COM_VENDAS:(\d+)/);
    if (vendas) return `Não apagado: esta pessoa tem ${vendas[1]} venda(s) com pagamento registado. O histórico de vendas é preservado.`;
    if (/admin_apagar_registo|membros_especiais|mestre_config|mestre_compras/.test(m)) return 'Falta correr database/v69.sql no Supabase (SQL Editor).';
    if (/(subcategory|main_idea|archived|ref_date|library_history)/.test(m)) return 'Falta correr database/fase-32-biblioteca.sql no Supabase (SQL Editor).';
    if (/orders_one_open_per_contact_product/.test(m)) return 'Já existe uma encomenda aberta deste produto para este contacto.';
    if (/phone_norm/.test(m)) return 'Já existe um contacto com este telefone.';
    if (/orders_payment_reference_uq/.test(m)) return 'Esta referência de pagamento já está associada a outra encomenda.';
    if (/reference_not_internal/.test(m)) return 'A referência de pagamento não pode ser igual à referência interna da encomenda.';
    if (/dedicat/i.test(m)) return m;
    if (/journey_support_requests|portfolio_items|support-attachments/i.test(m)) return 'Falta executar database/v18-site-experience.sql no Supabase (SQL Editor).';
    if (/column .* does not exist|schema cache|relation .* does not exist|journey_settings/i.test(m)) return 'Falta executar a migração database/jornada-v13-conteudos.sql no Supabase (SQL Editor).';
    if (/row-level security|permission denied/.test(m)) return 'Sem permissão para esta operação.';
    return m;
  }
  const run = async fn => { try { return await fn(); } catch (e) { toast(friendly(e), true); console.error(e); } };
  const q = async p => { const r = await p; if (r.error) throw r.error; return r.data; };

  function openModal(html) { if ($('#modal').hidden && history.state && !history.state.m) history.pushState({ ...history.state, m: 1 }, ''); $('#modal-body').innerHTML = html; $('#modal').hidden = false; $('#modal').scrollTop = 0; const d = $('#modal .dialog'); if (d) d.scrollTop = 0; }
  // Voltar fecha primeiro a janela aberta; depois regressa à secção anterior.
  addEventListener('popstate', e => { const s = e.state; if (!s || !$('#view')) return; if (!$('#modal').hidden) return closeModal(); if (s.v === tab && s.a === tabArg) return history.back(); go(s.v, s.a, true); });
  function closeModal() { $('#modal').hidden = true; $('#modal-body').innerHTML = ''; }
  document.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  const el = (root, name) => $(`[name="${name}"]`, root);
  const val = (root, name) => { const el = $(`[name="${name}"]`, root); return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : null; };

  /* ---------- Arranque e autenticação ---------- */
  async function boot() {
    const app = $('#app');
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !window.supabase) {
      app.innerHTML = '<div class="login"><div class="panel"><h2>Painel</h2><p>Falta ligar o Supabase em <b>assets/js/config.js</b> (SUPABASE_URL e SUPABASE_ANON_KEY).</p></div></div>';
      return;
    }
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    const { data } = await sb.auth.getSession();
    if (!data.session) return showLogin();
    await afterLogin();
  }

  // Botão de texto para a app das senhas. No iPhone só um atalho do próprio aparelho a consegue abrir.
  function ligacaoSenhas() {
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const link = 'display:inline-block;padding:12px 0;color:#e7bd48;font-weight:700';
    return ios ? `<p style="text-align:center;margin:6px 0 0"><a style="${link}" href="shortcuts://run-shortcut?name=Senhas">Abrir a app das senhas</a></p>`
      : `<p style="text-align:center;margin:6px 0 0"><a style="${link}" href="https://passwords.google.com" target="_blank" rel="noopener">Abrir a app das senhas</a></p>`;
  }

  function showLogin(msg) {
    $('#app').innerHTML = `<div class="login"><div class="panel"><img class="login-logo" src="../assets/images/logo-xirimbimbi.svg" alt="Xirimbimbi" width="1083" height="664">
      <form id="f-login"><label>E-mail<input name="email" type="email" required autocomplete="username"></label>
      <label>Palavra-passe<input name="password" type="password" required autocomplete="current-password"></label>
      <button class="btn" type="submit">Entrar</button><p class="hint danger" id="login-msg">${esc(msg || '')}</p></form>${ligacaoSenhas()}</div></div>`;
    let fails = 0;
    $('#f-login').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, btn = $('button', f); btn.disabled = true;
      const { error } = await sb.auth.signInWithPassword({ email: val(f, 'email'), password: el(f, 'password').value });
      if (error) { fails++; $('#login-msg').textContent = 'E-mail ou palavra-passe incorrectos.'; setTimeout(() => { btn.disabled = false; }, Math.min(fails * 1500, 10000)); return; }
      if (window.XIRI_CODIGO_ACTIVO) {
        const email = val(f, 'email');
        await sb.auth.signOut({ scope: 'local' });
        await window.XiriCodigo(sb, email, $('#app'));
      }
      await afterLogin();
    });
  }

  async function afterLogin() {
    const aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal.data && aal.data.nextLevel === 'aal2' && aal.data.currentLevel !== 'aal2') return showMfa();
    const u = await sb.auth.getUser(); user = u.data && u.data.user;
    if (!user) return showLogin();
    const adm = await sb.from('admins').select('user_id').eq('user_id', user.id);
    if (adm.error || !adm.data || !adm.data.length) {
      $('#app').innerHTML = '<div class="login"><div class="panel"><h2>Sem acesso</h2><p>Esta conta não tem permissões de administrador.</p><button class="btn ghost" id="out">Sair</button></div></div>';
      $('#out').onclick = logout; return;
    }
    window.XiriPresencaSB = sb; shell(); if (new URLSearchParams(location.search).has('ver')) run(abrirAviso); else go(new URLSearchParams(location.search).get('sec') === 'clubi' ? 'clubi' : 'alertas'); window.Pagou?.(sb); ouvirAvisos(); badges(); setInterval(badges, 60000);
  }

  function showMfa() {
    // Atalho para a aplicação dos códigos. No computador não há ligação que a abra.
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const app = ios ? '' : /Android/.test(ua) ? 'intent://#Intent;package=com.google.android.apps.authenticator2;end' : '';
    const atalho = app ? `<p><a href="${app}">${ios ? 'Abrir Palavras-passe' : 'Abrir Google Authenticator'}</a></p>` : '';
    $('#app').innerHTML = `<div class="login"><div class="panel"><h2>Verificação</h2><p class="muted">Introduz o código de 6 dígitos da tua aplicação de autenticação.</p>
      <form id="f-mfa"><label>Código<input name="code" inputmode="numeric" maxlength="6" required autocomplete="one-time-code"></label>
      ${atalho}<button class="btn" type="submit">Confirmar</button> <button class="btn ghost" type="button" id="out">Sair</button><p class="hint danger" id="mfa-msg"></p></form></div></div>`;
    $('#out').onclick = logout;
    $('#f-mfa').addEventListener('submit', async e => {
      e.preventDefault();
      const fl = await sb.auth.mfa.listFactors();
      const factor = fl.data && fl.data.totp && fl.data.totp[0];
      if (!factor) { $('#mfa-msg').textContent = 'Sem factor configurado.'; return; }
      const ch = await sb.auth.mfa.challenge({ factorId: factor.id });
      if (ch.error) { $('#mfa-msg').textContent = 'Não foi possível validar.'; return; }
      const v = await sb.auth.mfa.verify({ factorId: factor.id, challengeId: ch.data.id, code: val(e.target, 'code') });
      if (v.error) { $('#mfa-msg').textContent = 'Código incorrecto.'; return; }
      await afterLogin();
    });
  }
  async function logout() { await sb.auth.signOut({ scope: 'local' }); location.reload(); }

  function shell() {
    $('#app').innerHTML = `<header class="top"><button class="btn ghost" id="navtoggle" aria-expanded="false" aria-controls="side">Menu</button><span class="brand">XIRIMBIMBI</span><span class="spacer"></span></header>
      <div class="layout"><nav class="side" id="side" aria-label="Secções do painel">${AREAS.map((a, i) => `<button data-area="${i}"><svg viewBox="0 0 24 24"><path d="${ICO[i]}"/></svg>${a.n}</button>`).join('')}<button id="tosite">Voltar ao site</button><button id="out">Sair</button></nav><div class="col"><nav id="sub" class="sub" aria-label="Separadores">${AREAS.map((a, i) => `<div data-g="${i}" hidden>${a.top.map(k => `<button data-tab="${k}">${NOMES[k]}</button>`).join('')}<select aria-label="Mais"><option value="">Mais</option>${a.mais.map(k => `<option value="${k}">${NOMES[k]}</option>`).join('')}</select></div>`).join('')}</nav><main id="view"></main></div></div>`;
    $('#out').onclick = logout;
    $('#tosite').onclick = () => { location.href = '/'; };
    const closeMenu = () => { $('#side').classList.remove('open'); $('#navtoggle').setAttribute('aria-expanded', 'false'); };
    document.addEventListener('pointerdown', e => { if (!e.target.closest('#side, #navtoggle')) closeMenu(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
    $('#navtoggle').addEventListener('click', () => { const o = $('#side').classList.toggle('open'); $('#navtoggle').setAttribute('aria-expanded', o); });
    $$('#side [data-area]').forEach(b => b.addEventListener('click', () => go(AREAS[b.dataset.area].top[0])));
    $$('#sub [data-tab]').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
    $$('#sub select').forEach(x => x.addEventListener('change', () => { if (x.value) go(x.value); }));
    startIdleTimer();
  }
  // Termina a sessão do painel após 30 minutos sem actividade.
  let idleT = null, idleBound = false;
  function startIdleTimer() {
    const bump = () => { clearTimeout(idleT); idleT = setTimeout(() => { toast('Sessão terminada por inactividade.'); logout(); }, 30 * 60 * 1000); };
    if (!idleBound) { idleBound = true; ['click', 'keydown', 'touchstart', 'mousemove'].forEach(ev => document.addEventListener(ev, bump, { passive: true })); }
    bump();
  }
  // Bolas com o número de pendentes (mensagens novas, apoio por resolver, pedidos do livro por pagar).
  async function badges() {
    const n = async query => { const { count, error } = await query; return error ? 0 : count || 0; };
    const head = t => sb.from(t).select('*', { count: 'exact', head: true });
    const c = {
      contactos: await n(head('contacts').eq('status', 'novo_lead').gt('created_at', visto('contactos'))),
      apoio: await n(head('journey_support_requests').not('status', 'in', '(resolvido,arquivado)').gt('created_at', visto('apoio'))),
      'enc-livro': await n(sb.from('orders').select('*,products!inner(kind)', { count: 'exact', head: true }).eq('products.kind', 'book').eq('payment_status', 'pendente').gt('created_at', visto('enc-livro')))
    };
    const put = (el, v) => { if (!el) return; let s = el.querySelector('.bola'); if (!s) { s = document.createElement('span'); s.className = 'bola'; el.appendChild(s); } s.textContent = v; s.hidden = !v; };
    Object.entries(c).forEach(([k, v]) => put($(`#sub [data-tab="${k === 'apoio' ? 'mensagens' : k}"]`), v));
    put($('#navtoggle'), Object.values(c).reduce((a, b) => a + b, 0));
  }
  function visto(t) { try { return localStorage.getItem('visto:' + t) || '1970-01-01T00:00:00Z'; } catch { return '1970-01-01T00:00:00Z'; } }
  function go(t, arg, volta) {
    if (t === 'encomendas') t = ordKind === 'journey' ? 'enc-jornada' : 'enc-livro';
    if (t === 'apoio' || t === 'social' || t === 'respostas') t = 'mensagens';
    if (t === 'membros') { t = 'crm'; arg = 'membros'; }
    const estado = { v: t, a: arg == null ? null : arg };
    if (!volta) history[!history.state || history.state.m || (history.state.v === estado.v && history.state.a === estado.a) ? 'replaceState' : 'pushState'](estado, '');
    tab = t; tabArg = estado.a;
    if (t === 'mensagens') { try { localStorage.setItem('visto:apoio', new Date().toISOString()); } catch {} }
    try { localStorage.setItem('visto:' + t, new Date().toISOString()); } catch {}
    const bola = $(`#sub [data-tab="${t}"] .bola`); if (bola) { bola.hidden = true; bola.textContent = ''; if (![...$$('#sub .bola')].some(x => !x.hidden)) { const m = $('#navtoggle .bola'); if (m) m.hidden = true; } }
    $$('#sub [data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === separador(t)); });
    const ar = grupoDe(separador(t));
    $$('#side [data-area]').forEach(b => b.classList.toggle('on', +b.dataset.area === ar));
    $$('#sub [data-g]').forEach(g => { g.hidden = +g.dataset.g !== ar; const x = g.querySelector('select'); x.value = AREAS[g.dataset.g].mais.includes(t) ? t : ''; x.classList.toggle('on', !!x.value); });
    const sd = $('#side'); if (sd) sd.classList.remove('open');
    const v = $('#view'); v.innerHTML = '<p class="muted">A carregar…</p>';
    $('#cabas')?.remove();
    const partes = CONTEUDO[separador(t)];
    if (partes) {
      v.insertAdjacentHTML('beforebegin', `<div class="bar chips" id="cabas">${partes.map(([k, n]) => `<button class="btn" type="button" data-c="${k}" aria-pressed="${k === t || (k === 'estrutura' && t === 'serie')}">${n}</button>`).join('')}</div>`);
      $$('#cabas [data-c]').forEach(b => b.onclick = () => go(b.dataset.c));
    }
    sb.from('clubi_pedidos').select('*', { count: 'exact', head: true }).eq('estado', 'espera').then(r => { const b = $('#side [data-area="6"]'); if (!b) return; b.querySelector('.bola')?.remove(); if (r.count) b.insertAdjacentHTML('beforeend', ` <b class="bola" style="background:#c0392b;color:#fff;border-radius:9px;padding:0 6px">${r.count}</b>`); });
    // Uma só página de vendas, com três separadores.
    $('#vabas')?.remove();
    if (['vendas', 'visao', 'painel'].includes(t)) {
      v.insertAdjacentHTML('beforebegin', `<div class="bar chips" id="vabas">${[['vendas', 'Vendas'], ['visao', 'Gráficos'], ['painel', 'Indicadores']].map(([k, n]) => `<button class="btn" type="button" data-v="${k}" aria-pressed="${k === t}">${n}</button>`).join('')}</div>`);
      $$('#vabas [data-v]').forEach(b => b.onclick = () => go(b.dataset.v));
    }
    const extra = m => window.Leitores({ sb, $, $$, esc, q, run, toast, openModal, closeModal }, m);
    const fn = { leitores: () => extra('leitores'), amazon: () => extra('amazon'), clubi: () => window.ClubiAdmin({ sb, $, $$, esc, q, run, toast, openModal, closeModal, imgField, bindImgFields, abrirApoio }, tabArg || 'geral'), livro: () => viewConteudo('literatura', PAGINAS_LIVRO), conta: viewConta, projectos: () => window.Servicos($('#view'), { sb, esc, toast, abrirContacto: id => run(() => openContact(id)) }), geral: () => window.Geral($('#view'), { sb, esc }), alertas: viewAlertas, clientes: viewClientes, cupoes: async () => { $('#view').innerHTML = '<h2>Cupões</h2><div id="cupoes-corpo"></div>'; await desenharCupoes($('#cupoes-corpo')); }, vendas: () => window.Vendas({ sb, esc, toast }), visao: async () => { await window.Visao({ sb, $, $$, esc, run })(); }, painel: viewPainel, comentarios: viewComentarios, contactos: viewContactos, portfolio: viewPortfolio, 'enc-livro': () => viewEncomendas('book'), 'enc-jornada': () => viewEncomendas('journey'), estrutura: viewEstrutura, acessos: viewAcessos, serie: () => viewSerie(arg), biblioteca: viewBiblioteca, mapa: () => viewMapa(arg), diag: viewDiag, hotmart: viewHotmart, produtos: viewProdutos, crm: async () => { await viewCrm(arg); await window.CrmOrigem(sb, $('#view'), esc); }, mensagens: viewMensagens, mestres: viewMestres, envios: () => viewEnvios(arg), whatsapp: () => viewWhatsApp(arg), 'crm-livro': () => viewCrmProduto('Judas Tem Depressão', /livro|book|judas/i), 'crm-jornada': viewLeads, agenda: viewAgenda, integracoes: viewIntegracoes, especiais: () => viewEspeciais(arg), conteudo: () => viewConteudo(arg), playbook: () => viewPlaybook(), 'pb-jornada': () => viewPlaybook(/jornada|s[eé]rie/i, 'da Jornada', 'Jornada do Criador'), 'pb-livro': () => viewPlaybook(/livro|judas/i, 'do livro', 'Livro'), 'pb-design': () => viewPlaybook(/design/i, 'de design', 'Design'), 'pb-criativa': () => viewPlaybook(/criativa/i, 'de direcção criativa', 'Direcção criativa'), 'crm-design': () => viewCrmProduto('Design', /design/i), 'crm-criativa': () => viewCrmProduto('Direcção criativa', /criativa/i), jornada: viewJornada, convites: viewConvites, historico: viewHistorico, seguranca: viewConta }[t];
    run(fn);
  }

  /* ---------- Painel (indicadores) ---------- */
  async function viewComentarios() {
    const [rows, chs, bib] = await Promise.all([q(sb.from('comentarios').select('*').order('criado', { ascending: false }).limit(200)), q(sb.from('journey_chapters').select('id,title')), soft(sb.from('library_items').select('id,title'))]);
    const den = new Set(((await soft(sb.from('comentario_reaccoes').select('comentario').eq('tipo', 'denuncia'))) || []).map(x => x.comentario));
    const cap = v => { const id = String(v || ''); return id.startsWith('vid:') ? 'Vídeo no Feed' : id.startsWith('bib:') ? 'Biblioteca: ' + ((bib || []).find(x => 'bib:' + x.id === id)?.title || 'item') : chs.find(c => String(c.id) === id)?.title || 'Capítulo'; };
    $('#view').innerHTML = `<h2>Comentários</h2>${rows.length ? rows.map(c => `<form class="panel" data-id="${esc(c.id)}">${den.has(c.id) ? '<span class="pill">Denunciado</span> ' : ''}<b>${esc(c.nome)}</b> <span class="muted small">${esc(cap(c.capitulo))}, ${new Date(c.criado).toLocaleString('pt-PT')}${c.pai ? ', resposta' : ''}</span><p>${esc(c.texto)}</p><textarea name="r" rows="2" maxlength="2000" aria-label="Resposta" placeholder="Responder"></textarea><div class="bar"><button class="btn">Responder</button><button class="btn ghost" type="button" data-apagar>Apagar</button></div></form>`).join('') : '<p class="muted">Ainda não há comentários.</p>'}`;
    $$('#view form[data-id]').forEach(f => { const c = rows.find(x => x.id === f.dataset.id);
      f.onsubmit = e => { e.preventDefault(); const texto = f.elements.r.value.trim(); if (texto) run(async () => { await q(sb.from('comentarios').insert({ capitulo: c.capitulo, pai: c.pai || c.id, texto })); fetch('/api/avisos-push', { method: 'POST' }).catch(() => {}); toast('Resposta publicada.'); await viewComentarios(); }); };
      const a = f.querySelector('[data-apagar]'); a.onclick = () => { if (!a.dataset.ok) { a.dataset.ok = 1; a.textContent = 'Confirmar que apagas'; return; } run(async () => { await q(sb.from('comentarios').delete().eq('id', c.id)); await viewComentarios(); }); };
    });
  }

  async function viewPainel() {
    const [contacts, orders, ents, chs, mods, lib, hot] = await Promise.all([
      q(sb.from('contacts').select('id,name,status,created_at').order('created_at', { ascending: false }).limit(1000)),
      q(sb.from('orders').select('id,contact_id,ref,status,payment_status,amount_kz,payment_confirmed_at,created_at,contacts(name),products(name,kind)').order('created_at', { ascending: false }).limit(1000)),
      q(sb.from('journey_entitlements').select('id,status').limit(5000)),
      q(sb.from('journey_chapters').select('id,published')),
      q(sb.from('journey_modules').select('id,published')),
      q(sb.from('library_items').select('id,published')),
      soft(sb.from('webhook_events').select('id,status').eq('provider', 'hotmart').order('received_at', { ascending: false }).limit(100))
    ]);
    const month = new Date().toISOString().slice(0, 7), sum = a => a.reduce((s, o) => s + Number(o.amount_kz || 0), 0);
    const kindOf = o => (o.products || {}).kind || 'book';
    const block = (list, withMonth) => { const open = list.filter(o => !['concluido', 'cancelado'].includes(o.status)), wait = list.filter(o => o.status === 'a_aguardar_pagamento'), paid = list.filter(o => o.payment_status === 'pago' && (o.payment_confirmed_at || '').slice(0, 7) === month);
      return `<div class="card"><b>${open.length}</b><span>Encomendas abertas</span></div><div class="card"><b>${wait.length}</b><span>A aguardar pagamento · ${kz(sum(wait))}</span></div><div class="card"><b>${paid.length}</b><span>Pagas este mês · ${kz(sum(paid))}</span></div>`; };
    const pubN = a => a.filter(x => x.published).length;
    const badHot = (hot || []).filter(e => EVT_BAD.includes(e.status)).length;
    const byStatus = CONTACT_ST.map(([c, l]) => `<span class="pill ${c}">${esc(l)}: ${contacts.filter(x => x.status === c).length}</span>`).join(' ');
    $('#view').innerHTML = `<h2>Resumo</h2><div class="panel note">Se algo não funciona (formulário, e-mails, acessos), abre <b>Sistema, Diagnóstico</b>: diz exactamente o que falta e como corrigir.</div>
      <h3 class="area-h">Judas Tem Depressão</h3><div class="cards">${block(orders.filter(o => kindOf(o) === 'book'))}</div>
      <h3 class="area-h">A Jornada do Criador</h3><div class="cards"><div class="card"><b>${ents.filter(e => e.status === 'active').length}</b><span>Acessos activos</span></div><div class="card"><b>${pubN(chs)} / ${chs.length}</b><span>Capítulos publicados</span></div><div class="card"><b>${pubN(mods)} / ${mods.length}</b><span>Módulos publicados</span></div><div class="card"><b>${pubN(lib)} / ${lib.length}</b><span>Referências publicadas</span></div>${block(orders.filter(o => kindOf(o) === 'journey'))}</div>
      ${badHot ? `<div class="panel warn"><b>${badHot} evento(s) da Hotmart com problemas.</b> Vê Integrações › Eventos Hotmart.</div>` : ''}
      <h3 class="area-h">Comunicação</h3><div class="cards"><div class="card"><b>${contacts.filter(eNovo).length}</b><span>Novos contactos (7 dias)</span></div><div class="card"><b>${contacts.length}</b><span>Contactos</span></div></div>
      <div class="panel"><h3 style="margin-top:0">Funil de contactos</h3><div class="row">${byStatus}</div></div>
      <h3 class="area-h">Últimas encomendas</h3>${ordersTable(orders.slice(0, 10))}`;
    bindOrderRows();
  }

  /* ---------- Google (Gmail e Agenda), só se houver GOOGLE_CLIENT_ID em config.js ---------- */
  let gToken = null, gFim = 0;
  if (cfg.GOOGLE_CLIENT_ID) { const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; document.head.appendChild(sc); }
  function googleToken() {
    if (gToken && Date.now() < gFim) return Promise.resolve(gToken);
    if (!window.google?.accounts) return Promise.reject(new Error('O Google não carregou. Verifica a política de segurança (_headers).'));
    return new Promise((ok, no) => google.accounts.oauth2.initTokenClient({ client_id: cfg.GOOGLE_CLIENT_ID, scope: 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/calendar.events',
      callback: t => { if (t.error) return no(new Error('Google: ' + t.error)); gToken = t.access_token; gFim = Date.now() + (Number(t.expires_in) - 60) * 1000; ok(gToken); },
      error_callback: e => no(new Error('Google: ' + (e.type || 'janela fechada'))) }).requestAccessToken());
  }
  async function google_(url, corpo) {
    const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + await googleToken(), 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error('Google: ' + (j.error?.message || r.status)); }
    return r.json();
  }
  const b64 = t => btoa(String.fromCharCode(...new TextEncoder().encode(t)));
  function gmailEnviar(para, assunto, texto) {
    const msg = `To: ${para.replace(/[\r\n]/g, '')}\r\nSubject: =?UTF-8?B?${b64(assunto.replace(/[\r\n]/g, ' '))}?=\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64(texto)}`;
    return google_('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { raw: b64(msg).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') });
  }
  function agendar(titulo, descricao) {
    const d = new Date(Date.now() + 864e5); d.setHours(10, 0, 0, 0);
    return google_('https://www.googleapis.com/calendar/v3/calendars/primary/events', { summary: titulo, description: descricao, start: { dateTime: d.toISOString() }, end: { dateTime: new Date(+d + 18e5).toISOString() } });
  }

  /* ---------- Contactos ---------- */
  const areaDe = c => { const t = ((c.tags || []).join(' ') + ' ' + (c.origin || '')).toLowerCase(); return /jornada|hotmart|s[eé]rie/.test(t) ? 'Jornada' : /livro|book|judas/.test(t) ? 'Livro' : /design/.test(t) ? 'Design' : /direc|v[ií]deo/.test(t) ? 'Direcção criativa' : 'Outros'; };
  async function viewContactos() {
    const rows = await q(sb.from('contacts').select('*').order('updated_at', { ascending: false }).limit(1000));
    let area = 'Recentes';
    $('#view').innerHTML = `<h2>Contactos</h2><div class="bar"><input id="s" placeholder="Pesquisar nome, telefone, e-mail, etiqueta"><select id="st">${opts(CONTACT_ST, '', 'Todos os estados')}</select><button class="btn" id="new">Novo contacto</button></div><div class="bar chips" id="areas"></div><div id="tbl"></div>`;
    const draw = () => {
      const s = $('#s').value.toLowerCase(), st = $('#st').value;
      const f = rows.filter(c => (!st || c.status === st) && (!s || [c.name, c.phone, c.email, (c.tags || []).join(' ')].join(' ').toLowerCase().includes(s)));
      const lido = c => { try { return localStorage.getItem('lido:' + c.id) || ''; } catch { return ''; } };
      const novo = c => !lido(c) && Date.now() - new Date(c.created_at) < 7 * 864e5;
      const naArea = a => f.filter(c => a === 'Recentes' ? Date.now() - new Date(c.created_at) < 7 * 864e5 : areaDe(c) === a);
      $('#areas').innerHTML = ['Recentes', 'Jornada', 'Livro', 'Design', 'Direcção criativa', 'Outros'].map(a => { const n = naArea(a).filter(novo).length; return `<button class="btn" type="button" data-area="${a}" aria-pressed="${a === area}">${a}${n ? ` <b style="background:#c0392b;color:#fff;border-radius:9px;padding:0 7px">${n}</b>` : ''}</button>`; }).join('');
      $$('#areas [data-area]').forEach(b => b.onclick = () => { area = b.dataset.area; draw(); });
      $('#tbl').innerHTML = naArea(area).map(c => `<div class="panel click" data-id="${c.id}">${novo(c) ? '<b style="color:#c0392b">novo · </b>' : ''}<b>${esc(c.name || c.email || c.phone)}</b> <span class="muted small">${esc(areaDe(c))} · ${esc(c.origin || '')} · ${dt(c.created_at)}</span><p class="muted small">${esc(c.comportamento || c.email || c.phone || '')}</p>${window.XiriNumero(c.phone) ? '<button type="button" class="btn btn-wa mini" data-zap>WhatsApp</button>' : ''}</div>`).join('') || '<p>Ninguém nesta área.</p>';
      $$('#tbl [data-id]').forEach(el => el.addEventListener('click', () => { try { localStorage.setItem('lido:' + el.dataset.id, '1'); } catch {} el.querySelector('b[style]')?.remove(); }));
      $$('[data-id]', $('#tbl')).forEach(tr => tr.addEventListener('click', e => run(() => openContact(tr.dataset.id, e.target.closest('[data-zap]') ? 'com' : undefined))));
    };
    $('#s').addEventListener('input', draw); $('#st').addEventListener('change', draw); $('#new').addEventListener('click', () => openContactForm());
    draw();
    barraMassa($('#tbl'), () => $$('#tbl [data-id]'), d => d.dataset.id);
  }

  function contactFormHtml(c) {
    return `<div class="grid2"><label>Nome<input name="name" value="${esc(c.name)}"></label><label>Telefone / WhatsApp<input name="phone" value="${esc(c.phone)}"></label>
      <label>E-mail<input name="email" type="email" value="${esc(c.email)}"></label><label>Estado<select name="status">${opts(CONTACT_ST, c.status || 'novo_lead')}</select></label>
      <label>Etiquetas (separadas por vírgulas)<input name="tags" value="${esc((c.tags || []).join(', '))}"></label><label>Origem<input name="origin" value="${esc(c.origin || 'manual')}"></label></div>`;
  }
  function readContact(root) {
    const phone = val(root, 'phone');
    return { name: val(root, 'name') || null, phone: phone || null, phone_norm: digits(phone) || null, email: val(root, 'email') || null, status: val(root, 'status'), origin: val(root, 'origin') || 'manual', tags: (val(root, 'tags') || '').split(',').map(s => s.trim()).filter(Boolean) };
  }
  // Mesmo e-mail (sem distinguir maiúsculas) ou mesmo telefone (últimos 9 algarismos).
  async function acharRepetido(n, menos) {
    const testes = [];
    if (n.email) testes.push(sb.from('contacts').select('id,name,email,phone').ilike('email', n.email.trim().replace(/[\\%_]/g, '\\$&')));
    if (n.phone_norm) testes.push(n.phone_norm.length >= 9 ? sb.from('contacts').select('id,name,email,phone').like('phone_norm', '%' + n.phone_norm.slice(-9)) : sb.from('contacts').select('id,name,email,phone').eq('phone_norm', n.phone_norm));
    for (const t of testes) { const r = (await q(t.limit(5))).find(x => x.id !== menos); if (r) return r; }
  }
  function avisoRepetido(r) {
    openModal(`<h2>Este contacto já existe</h2><p><b>${esc(r.name || 'Sem nome')}</b><br>${esc(r.email || '')} ${esc(r.phone || '')}</p><button type="button" class="btn" id="rep-abrir">Abrir e editar</button>`);
    $('#rep-abrir').onclick = () => run(async () => { closeModal(); await openContact(r.id); });
  }
  function openContactForm(inicial = {}) {
    openModal(`<h2>Novo contacto</h2><form id="f">${contactFormHtml(inicial)}<button class="btn" type="submit">Guardar</button></form>`);
    $('#f').addEventListener('submit', e => { e.preventDefault(); run(async () => { const n = readContact(e.target); if (!n.name && !n.email && !n.phone) return toast('Preenche pelo menos um: nome, e-mail ou telefone.', true); const rep = await acharRepetido(n); if (rep) return avisoRepetido(rep); const r = await q(sb.from('contacts').insert(n).select('id').single()); toast('Contacto criado.'); closeModal(); go('contactos'); openContact(r.id); }); });
  }
  /* ---------- Mensagens prontas: abrir no WhatsApp com o texto escrito ---------- */
  const CAT_ESP = 'WhatsApp · Membros especiais';
  // Ficha: dados, serviços e pagamentos, conversa, mensagem e, no fundo, as acções.
  async function arrumarFicha(c, alvo) {
    // Três separadores: Conversa, Compras, Dados. Acções sempre no topo.
    const com = $('#s-com'), raiz = com.parentNode, dados = $('details', raiz), fundo = $('.ficha-acoes', raiz);
    const caixa = document.createElement('div'), nav = document.createElement('div'); nav.className = 'fx-nav';
    const p = ['Conversa', 'Compras', 'Dados'].map((t, i) => { const d = document.createElement('div'), b = document.createElement('button'); b.type = 'button'; b.textContent = t; d.hidden = !!i;
      b.onclick = () => { p.forEach(x => { x.d.hidden = x.d !== d; x.b.classList.toggle('on', x.d === d); }); }; if (!i) b.className = 'on'; nav.append(b); return { d, b }; });
    const titulo = n => [...raiz.children].find(x => x.tagName === 'H3' && x.textContent === n);
    const conv = $('.conv', raiz), h = titulo('Conversa'), enc = titulo('Encomendas'), gerir = $('#f', raiz).closest('details'), apagar = $('.apagar', raiz);
    fundo.after($('#s-fu', raiz), nav, p[0].d, p[1].d, p[2].d);
    if (h) { h.nextElementSibling.remove(); h.remove(); }
    p[0].d.append(conv, com);
    p[1].d.append(caixa); while (enc && enc.nextElementSibling?.tagName === 'P') p[1].d.append(enc.nextElementSibling); if (enc) enc.remove();
    [...raiz.children].filter(x => x.tagName === 'H3' && x.textContent === 'Mestre da Jornada').forEach(x => { x.nextElementSibling.nextElementSibling?.remove(); x.nextElementSibling.remove(); x.remove(); });
    dados.querySelectorAll('p').forEach(x => { if (/^(E-mail|Telefone):/.test(x.textContent)) x.remove(); });
    dados.open = true; dados.querySelector('summary').hidden = true;
    p[2].d.append(dados, gerir, apagar);
    if (!alvo) { $('#ab-com').click(); raiz.closest('[class*=modal]')?.scrollTo(0, 0); }
    conv.scrollTop = conv.scrollHeight;
    com.querySelector('h3')?.remove();
    $('#ab-com').addEventListener('click', () => p[0].b.click());
    await servicos(c, caixa);
    await relacoes(c, caixa);
  }
  // Ficha única: tudo o que liga a pessoa ao negócio, pelo e-mail.
  async function relacoes(c, caixa) {
    const mail = String(c.email || '').toLowerCase(); if (!mail) return;
    const [cl, mem] = await Promise.all([soft(sb.from('clubi_membros').select('user_id,estado,entrou_em').ilike('email', mail.replace(/[\\%_]/g, '\\$&'))), soft(sb.rpc('admin_membros'))]);
    const conta = (mem || []).find(x => String(x.email).toLowerCase() === mail), uid = cl?.[0]?.user_id || conta?.user_id;
    const [ac, ap] = uid ? await Promise.all([soft(sb.from('journey_entitlements').select('status').eq('user_id', uid)), soft(sb.from('clubi_apoios').select('valor,moeda').eq('user_id', uid).eq('estado', 'confirmado'))]) : [null, null];
    const linha = (t, v) => `<p><b>${t}:</b> ${esc(v)}</p>`;
    caixa.parentElement.querySelector('.relacoes')?.remove();
    caixa.insertAdjacentHTML('afterend', `<div class="panel relacoes"><h3 style="margin-top:0">Relação com o negócio</h3>${linha('Conta no site', conta || uid ? 'sim' : 'não')}${linha('CLUBI', cl?.[0]?.estado || 'não é membro')}${linha('Jornada', ac?.some(x => x.status === 'active') ? 'acesso activo' : 'sem acesso activo')}${linha('Apoio confirmado', ap?.length ? ap.map(x => `${x.valor} ${x.moeda}`).join(', ') : 'nenhum')}</div>`);
  }
  async function servicos(c, caixa) {
    const rows = await soft(sb.from('contacto_servicos').select('*').eq('contact_id', c.id).order('criado'));
    if (!rows) return void (caixa.innerHTML = '<div class="panel warn">Falta correr database/fase-10-biblioteca-servicos.sql.</div>');
    const compras = ((await soft(sb.rpc('admin_clientes'))) || []).filter(x => x.contact_id === c.id || (c.email && x.email === c.email.toLowerCase())).map(x => x.produtos).filter(Boolean);
    caixa.innerHTML = `<h3>Produtos e serviços</h3>${compras.length ? `<p class="small">Compras registadas pelo sistema: ${esc(compras.join(', '))}</p>` : ''}
      ${rows.map(r => `<button type="button" class="btn ghost" data-s="${esc(r.id)}">${esc(r.nome)} · ${esc(r.pago)} de ${esc(r.valor)} ${esc(r.moeda)} · ${esc(r.estado)}</button>`).join(' ') || '<p class="muted small">Ainda sem registos.</p>'}
      <button type="button" class="btn ghost" id="sv-novo">+ Adicionar</button><form class="panel" id="sv" hidden><input type="hidden" name="id"><div class="grid2"><label>Tipo<select name="tipo">${opts([['servico', 'Serviço'], ['produto', 'Produto']], 'servico')}</select></label><label>Nome<input name="nome" required></label><label>Valor total<input name="valor" type="number" min="0" step="0.01" value="0"></label><label>Já pago<input name="pago" type="number" min="0" step="0.01" value="0"></label><label>Moeda<select name="moeda">${opts([['AOA', 'AOA'], ['USD', 'USD'], ['BRL', 'BRL']], 'AOA')}</select></label><label>Estado<select name="estado">${opts([['proposta', 'Proposta'], ['parcial', 'Pago em parte'], ['pago', 'Pago'], ['entregue', 'Entregue'], ['cancelado', 'Cancelado']], 'proposta')}</select></label></div><button class="btn" type="submit">Guardar</button></form>`;
    const f = $('#sv', caixa);
    $('#sv-novo', caixa).onclick = () => { f.reset(); el(f, 'id').value = ''; f.hidden = !f.hidden; };
    $$('[data-s]', caixa).forEach(b => b.onclick = () => { f.hidden = false; const r = rows.find(x => x.id === b.dataset.s); ['id', 'tipo', 'nome', 'valor', 'pago', 'moeda', 'estado'].forEach(k => { el(f, k).value = r[k]; }); });
    f.onsubmit = e => { e.preventDefault(); run(async () => {
      const row = { contact_id: c.id, tipo: val(f, 'tipo'), nome: val(f, 'nome'), valor: Number(val(f, 'valor') || 0), pago: Number(val(f, 'pago') || 0), moeda: val(f, 'moeda'), estado: val(f, 'estado') }, id = val(f, 'id');
      await q(id ? sb.from('contacto_servicos').update(row).eq('id', id) : sb.from('contacto_servicos').insert(row)); toast('Guardado.'); await servicos(c, caixa); }); };
  }
  async function openContact(id, alvo) {
    const [c, inter, ords, membros, esp] = await Promise.all([
      q(sb.from('contacts').select('*').eq('id', id).single()),
      q(sb.from('interactions').select('*').eq('contact_id', id).order('created_at', { ascending: false }).limit(200)),
      q(sb.from('orders').select('id,ref,status,payment_status,amount_kz,created_at,products(name)').eq('contact_id', id).order('created_at', { ascending: false })),
      soft(sb.rpc('admin_membros')),
      soft(sb.from('membros_especiais').select('*').eq('contact_id', id))
    ]);
    const mail = String(c.email || '').toLowerCase(), conta = mail ? (membros || []).find(x => String(x.email).toLowerCase() === mail) : null;
    const cria = conta && conta.cria ? (await q(sb.from('crias').select('*').eq('user_id', conta.user_id)))[0] : null;
    // "mestre" sem conta (fichas antigas) continua visível, mas sem benefícios até ser confirmado.
    const etiqueta = (c.tags || []).includes('mestre'), mestre = !!cria || etiqueta, especial = (esp || [])[0];
    let definicoes = '', jornada = false;
    if (mestre) {
      const [acessos, espera] = conta ? await Promise.all([soft(sb.from('journey_entitlements').select('status').eq('user_id', conta.user_id)), soft(sb.from('espera_cria').select('criado').eq('user_id', conta.user_id))]) : [null, null];
      const activo = (acessos || []).some(a => a.status === 'active'); jornada = activo;
      const linhas = [
        ['Estatuto', cria ? 'Mestre da Jornada' : 'Por confirmar: falta ligar o estatuto à conta (em "Editar e gerir")'],
        ['Mestre desde', cria ? dt(cria.desde) : ''],
        ['Entrada', cria ? (cria.origem === 'cupao' ? 'Automática, compra com o cupão ' + (cria.cupao || '') : 'Atribuição manual') : ''],
        ['Conta', conta ? 'Tem conta' : 'Sem conta na plataforma'],
        ['Acesso à Jornada', conta ? (activo ? 'Activo' : 'Sem acesso activo') : '']
      ].filter(x => x[1]);
      definicoes = `<h3>Mestre da Jornada</h3><div class="panel">${linhas.map(([k, v]) => `<p><b>${k}:</b> ${esc(v)}</p>`).join('')}</div>
        <details class="panel"><summary>Benefício: Começo do Cria · Em breve</summary>
        <p><b>Estado:</b> ${cria ? 'Terá acesso. A funcionalidade ainda não está disponível.' : 'Terá acesso depois de o estatuto ser confirmado. Ainda não está disponível.'}${(espera || []).length ? ' Já pediu para entrar na lista de espera.' : ''}</p>
        <p><b>O que é:</b> mapeia os teus interesses, o que sabes, o que já fazes, concorrentes e clientes, para definir como comunicar e o que vender.</p>
        <p><b>Vantagens:</b> ajuda a definir a comunicação e a oferta, tanto de quem começa como de quem já tem negócio.</p>
        <p><b>Disponibilidade:</b> em breve.</p></details>`;
    }
    const waM = (await soft(sb.from('comunicacoes').select('*').eq('canal', 'whatsapp').order('criado', { ascending: false }).limit(500))) || [];
    const fone = digits(c.phone).slice(-9), conversa = [...inter.filter(i => !(i.channel === 'whatsapp' && i.direction === 'saida')), ...waM.filter(m => m.destino_id === id || (fone && String(m.destino).endsWith(fone))).map(m => ({ created_at: m.criado, channel: 'whatsapp', direction: m.direcao === 'entrada' ? 'entrada' : 'saida', body: [m.anexo_nome, m.texto || m.modelo, m.estado === 'falhou' && 'Falhou: ' + m.erro].filter(Boolean).join(' · ') }))].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    openModal(`<h2>${esc(c.name || c.email || 'Contacto')}</h2><p class="muted">${esc([c.phone, c.email].filter(Boolean).join(' · ') || 'Sem telefone nem e-mail')}</p>
      <p class="fx-selos">${mestre ? `<span>${cria ? 'Mestre' : 'Mestre por confirmar'}</span>` : ''}<span>${conta ? 'Tem conta' : 'Sem conta'}</span>${especial ? '<span>Especial</span>' : ''}${jornada ? '<span>A Jornada activa</span>' : ''}</p>
      <details class="panel"><summary>Dados do contacto</summary>${[['E-mail', c.email], ['Telefone', c.phone], ['Entrada', dt(c.created_at)], ['Origem', c.origin], ['Membro especial desde', especial && dt(especial.desde)], ['Consentimento comercial', c.consent_marketing ? 'Registado' : 'Sem registo']].filter(x => x[1]).map(([k, v]) => `<p><b>${k}:</b> ${esc(v)}</p>`).join('')}<label>Estado<select id="est">${opts(CONTACT_ST, c.status)}</select></label></details>
      <div class="ficha-acoes"><button type="button" class="btn" id="ab-com">Mensagem</button><button type="button" class="btn ghost" id="ab-fu">Follow-up</button><button type="button" class="btn ghost" id="ab-ed">Editar</button></div>
      <div id="s-fu" hidden><h3>Follow-up</h3><form id="fu" class="panel"><div class="grid2"><label>Data<input type="date" name="dia" required></label><label>Hora<input type="time" name="hora" value="10:00" required></label></div><label>Nota<textarea name="nota" rows="2" maxlength="1000"></textarea></label><button class="btn">Guardar</button> <span id="fu-e" role="status"></span></form></div>
      <div id="s-com" hidden><h3>Mensagem</h3>${conta ? '<p><button type="button" class="btn ghost" id="msg-area">Mensagem na área de membros</button></p>' : ''}<div id="cm-ficha"></div></div>
      ${definicoes}
      ${ords.length ? `<h3>Encomendas</h3>${ords.map(o => `<p>${esc(o.ref)} · ${esc((o.products || {}).name)} · ${kz(o.amount_kz)}</p>`).join('')}` : ''}
      <h3>Conversa</h3><div class="bar">${['', ...new Set(conversa.map(i => i.channel))].map(k => `<button type="button" class="btn ghost" data-canal="${esc(k)}">${esc(k ? label(CHANNELS, k) : 'Tudo')}</button>`).join('')}</div><div class="conv">${conversa.map(i => `<p data-c="${esc(i.channel)}" class="${i.direction === 'saida' ? 'eu' : ''}">${esc(i.body).replace(/\n/g, '<br>')}<small>${dt(i.created_at)} · ${esc(label(CHANNELS, i.channel))}</small></p>`).join('') || '<p class="vazio">Sem mensagens.</p>'}</div>
      <details><summary>Editar e gerir</summary><form id="f">${contactFormHtml(c)}<button class="btn" type="submit">Guardar alterações</button></form><p><button type="button" class="btn ghost" id="mestre">${cria ? 'Retirar de Mestre da Jornada' : 'Tornar Mestre da Jornada'}</button>${etiqueta && !cria ? ' <button type="button" class="btn ghost" id="sem-etiqueta">Retirar etiqueta de Mestre</button>' : ''} <button type="button" class="btn ghost" id="especial">${especial ? 'Retirar dos Membros especiais' : 'Adicionar aos Membros especiais'}</button> <button type="button" class="btn ghost" id="neword">Nova encomenda</button></p></details>
      <div class="apagar"><button type="button" class="link-apagar" id="apagar">Apagar registo</button><div id="apagar-c" class="panel warn" hidden>
        <p><b>Apagar o registo de ${esc(c.name || c.email || c.phone || 'esta pessoa')}?</b></p>
        <p class="small">Sai de Leads, Mestres da Jornada e Membros especiais. São apagadas a ficha, a conversa, o histórico de envios e os pedidos sem pagamento. Não se pode desfazer.</p>
        <p class="small">Ficam: a conta e o acesso à Jornada, as indicações e o pedido para não receber mensagens. Se houver vendas pagas, o registo não é apagado.</p>
        <button type="button" class="btn red" id="apagar-sim">Sim, apagar</button> <button type="button" class="btn ghost" id="apagar-nao">Cancelar</button></div></div>`);
    // Actualiza também a lista que está por trás da ficha.
    const recarregar = async () => { if (['mestres', 'especiais'].includes(tab)) go(tab); await openContact(id); };
    const abrir = async qual => {
      const s = $('#s-' + qual); if (!s) return;
      s.hidden = false;
      if (qual === 'com' && !$('#cm-ficha').children.length) await compor([id], '', $('#cm-ficha'), { especial: !!especial });
      s.scrollIntoView({ block: 'nearest' });
    };
    const bm = $('#mestre'); if (bm) { bm.textContent = cria ? 'Retirar Mestre' : 'Mestre'; $('.ficha-acoes').append(bm); }
    $('#ab-ed').onclick = () => { const d = $('#f').closest('details'); d.open = true; d.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    $('#ab-fu').onclick = () => run(() => abrir('fu'));
    $('#ab-com').onclick = () => run(() => abrir('com'));
    if (conta) $('#msg-area').onclick = () => comGrupo(() => window.XiriGrupo.abrir(sb, () => run(recarregar), [conta.user_id]));
    $('#est').onchange = e => run(async () => { await q(sb.from('contacts').update({ status: e.target.value }).eq('id', id)); toast('Estado guardado.'); });
    $('#mestre').onclick = () => run(async () => {
      if (cria) { if (!confirm('Retirar o estatuto de Mestre da Jornada?')) return; await q(sb.from('crias').delete().eq('user_id', conta.user_id)); }
      else { if (!conta) return toast('Essa pessoa ainda não tem conta na plataforma.', true); await q(sb.rpc('admin_add_cria', { p_email: conta.email })); }
      await recarregar(); });
    if ($('#sem-etiqueta')) $('#sem-etiqueta').onclick = () => run(async () => { await q(sb.from('contacts').update({ tags: c.tags.filter(t => t !== 'mestre') }).eq('id', id)); await recarregar(); });
    $('#especial').onclick = () => run(async () => {
      if (especial) { if (!confirm('Retirar dos Membros especiais? A ficha mantém-se.')) return; await q(sb.from('membros_especiais').delete().eq('contact_id', id)); }
      else await q(sb.from('membros_especiais').insert({ contact_id: id }));
      await recarregar(); });
    $('#neword').onclick = () => run(() => openNewOrder(id));
    $('#apagar').onclick = () => { $('#apagar-c').hidden = false; $('#apagar-c').scrollIntoView({ block: 'nearest' }); };
    $('#apagar-nao').onclick = () => { $('#apagar-c').hidden = true; };
    run(() => arrumarFicha(c, alvo));
    $('#apagar-sim').onclick = e => run(async () => {
      e.target.disabled = true;
      try { await q(sb.rpc('admin_apagar_registo', { p_contact: id })); }
      catch (err) { e.target.disabled = false; throw err; }
      closeModal(); go(tab); toast('Registo apagado.'); });
    $('#fu').onsubmit = e => { e.preventDefault(); run(async () => { const f = e.target, dia = val(f, 'dia'), hora = val(f, 'hora'), nota = val(f, 'nota'); await q(sb.from('interactions').insert({ contact_id: id, channel: 'nota', direction: 'nota', body: `Follow-up: ${dia} às ${hora}. ${nota}`, author: user.id })); const r = await chamar('/api/canais/agenda', { titulo: 'Follow-up: ' + (c.name || c.email || c.phone), inicio: new Date(`${dia}T${hora}:00+01:00`).toISOString(), minutos: 30, descricao: nota }); await openContact(id, 'fu'); $('#fu-e').textContent = r.ok ? 'Guardado na ficha e no Google Agenda.' : 'Guardado na ficha. Google Agenda falhou: ' + (r.j.erro || ''); }); };
    $('#f').addEventListener('submit', e => { e.preventDefault(); run(async () => { const n = readContact(e.target), rep = await acharRepetido(n, id); if (rep) return avisoRepetido(rep); await q(sb.from('contacts').update(n).eq('id', id)); toast('Guardado.'); if (tab === 'contactos') go('contactos'); }); });
    if (alvo) run(() => abrir(alvo));
    $$('tr[data-o]', $('#modal-body')).forEach(tr => tr.addEventListener('click', () => run(() => openOrder(tr.dataset.o))));
  }



  async function viewPortfolio(){
    const rows=await q(sb.from('portfolio_items').select('*').order('sort').order('created_at',{ascending:false}));
    $('#view').innerHTML=`<h2>Portfólio de Design</h2><p class="muted small">Adiciona, edita e publica trabalhos sem alterar o código do site. Cada trabalho abre uma galeria com a capa e todas as imagens adicionais que adicionares.</p><div class="bar"><button class="btn" id="new-portfolio">Adicionar trabalho</button></div><div class="cards">${rows.map(r=>`<article class="card click" data-port="${r.id}">${thumb(r.image_url)}<b>${esc(r.title)}</b><span>${esc(r.category)} · ${r.published?'Publicado':'Rascunho'}</span></article>`).join('')||'<div class="panel">Ainda não há trabalhos. Adiciona o primeiro.</div>'}</div>`;
    $('#new-portfolio').onclick=()=>editPortfolio({});$$('[data-port]').forEach(x=>x.onclick=()=>editPortfolio(rows.find(r=>r.id===x.dataset.port)));
  }
  function editPortfolio(r){
    openModal(`<h2>${r.id?'Editar trabalho':'Novo trabalho'}</h2><form id="portfolio-form"><label>Título<input name="title" required maxlength="160" value="${esc(r.title||'')}"></label><div class="grid2"><label>Categoria<input name="category" value="${esc(r.category||'design')}"></label><label>Ordem<input name="sort" type="number" value="${Number(r.sort||0)}"></label></div><label>Descrição<textarea name="description" rows="3">${esc(r.description||'')}</textarea></label>${imgField('image_url','Imagem de capa do projecto',r.image_url,'portfolio')}<label>Carregar várias imagens (PNG, JPG ou WebP)<input id="portfolio-gallery-files" type="file" accept="image/png,image/jpeg,image/webp" multiple></label><p class="hint" id="portfolio-gallery-status" aria-live="polite">Podes seleccionar várias imagens de uma vez. Também podes colar endereços HTTPS no campo abaixo.</p><label>Imagens adicionais (um endereço https:// por linha)<textarea name="gallery_images" rows="5">${esc((Array.isArray(r.gallery_images)?r.gallery_images:[]).join('\n'))}</textarea></label><label>Texto alternativo da imagem<input name="image_alt" value="${esc(r.image_alt||'')}"></label><label>Ligação do projecto (opcional)<input name="link_url" type="url" value="${esc(r.link_url||'')}" placeholder="https://…"></label><label class="chk"><input type="checkbox" name="published" ${r.published?'checked':''}> Publicar no site</label><div class="row"><button class="btn" type="submit">Guardar trabalho</button>${r.id?'<button class="btn red" type="button" id="delete-portfolio">Eliminar</button>':''}</div></form>`);
    bindImgFields($('#portfolio-form'));
    const galleryFiles=$('#portfolio-gallery-files'),galleryStatus=$('#portfolio-gallery-status');
    if(galleryFiles)galleryFiles.addEventListener('change',async e=>{const files=[...e.target.files];if(!files.length)return;galleryStatus.textContent='A carregar '+files.length+' imagem(ns)…';galleryStatus.className='hint';const area=$('#portfolio-form [name="gallery_images"]');const urls=area.value.split(/\r?\n/).map(x=>x.trim()).filter(x=>/^https:\/\//i.test(x));try{for(const file of files)urls.push(await uploadImage(file,'portfolio'));area.value=[...new Set(urls)].join('\n');galleryStatus.textContent=files.length+' imagem(ns) carregada(s). Guarda o trabalho para publicar a galeria.';}catch(er){galleryStatus.className='hint danger';galleryStatus.textContent=friendly(er)+' Podes continuar a colar URLs manualmente.';}e.target.value='';});
    $('#portfolio-form').onsubmit=e=>{e.preventDefault();run(async()=>{const f=e.target,row={title:val(f,'title'),category:val(f,'category')||'design',description:el(f,'description').value.trim()||null,image_url:val(f,'image_url')||null,gallery_images:el(f,'gallery_images').value.split(/\r?\n/).map(x=>x.trim()).filter(x=>/^https:\/\//i.test(x)),image_alt:val(f,'image_alt')||null,link_url:val(f,'link_url')||null,sort:Number(val(f,'sort')||0),published:val(f,'published'),updated_at:new Date().toISOString()};await q(r.id?sb.from('portfolio_items').update(row).eq('id',r.id):sb.from('portfolio_items').insert(row));toast('Trabalho guardado.');closeModal();go('portfolio');});};
    const del=$('#delete-portfolio');if(del)del.onclick=()=>run(()=>confirmDelete('portfolio_items',r.id,'este trabalho',()=>{closeModal();go('portfolio');}));
  }

  async function chamar(caminho, corpo) {
    const { data } = await sb.auth.getSession();
    try {
      const ficheiros = corpo instanceof FormData, headers = { Authorization: 'Bearer ' + data.session.access_token };
      if (!ficheiros) headers['Content-Type'] = 'application/json';
      const r = await fetch(caminho, { method: 'POST', headers, body: ficheiros ? corpo : JSON.stringify(corpo) });
      const j = await r.json().catch(() => ({ erro: r.status === 404 ? 'A função ' + caminho + ' não está publicada no Cloudflare.' : 'Erro ' + r.status }));
      return { ok: r.ok, j };
    } catch (e) { return { ok: false, j: { erro: 'Sem ligação: ' + e.message } }; }
  }
  /* ---------- Playbook dentro das conversas ---------- */
  const semAcentos = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const TEMAS = [['jornada', /jornada|serie|capitulo|biblioteca criativa|mapa do criador/], ['livro', /livro|judas|encomenda do livro|amazon/], ['design', /design|logotipo|identidade visual/], ['direccao', /direccao|direcao criativa|roteiro|video/]];
  const temasDe = t => { const x = semAcentos(t); return TEMAS.filter(([, re]) => re.test(x)).map(([k]) => k); };
  // Sugere primeiro o que é do mesmo tema; nunca sugere respostas de outro produto ou serviço.
  function sugerir(rows, contexto) {
    const temas = temasDe(contexto), palavras = new Set(semAcentos(contexto).split(/[^a-z0-9]+/).filter(w => w.length > 3));
    return rows.map(r => {
      const doTema = temasDe(r.category + ' ' + r.title);
      if (doTema.length && !doTema.some(t => temas.includes(t))) return { r, n: 0 };
      const comuns = new Set(semAcentos(r.category + ' ' + r.title + ' ' + r.body).split(/[^a-z0-9]+/).filter(w => palavras.has(w))).size;
      return { r, n: comuns + (doTema.length ? 10 : 0) };
    }).filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 3).map(x => x.r);
  }
  async function playbookNa(campo, contexto) {
    if (!campo) return;
    const rows = (await soft(sb.from('playbook').select('*').eq('active', true).order('sort').order('title'))) || [];
    rows.splice(0, rows.length, ...rows.filter(r => r.category !== 'Grupos WhatsApp'));
    if (!campo.isConnected) return;
    const caixa = document.createElement('div'); caixa.className = 'panel';
    if (!rows.length) { caixa.innerHTML = '<p class="muted small">Playbook sem respostas activas.</p>'; campo.closest('label').before(caixa); return; }
    const sug = sugerir(rows, contexto), cats = [...new Set(rows.map(r => r.category))];
    caixa.innerHTML = `<b>Playbook</b>${sug.length ? `<p class="muted small">Sugestões para esta conversa</p><div class="row">${sug.map(r => `<button type="button" class="btn ghost" data-pbi="${r.id}">${esc(r.title)}</button>`).join('')}</div>` : '<p class="muted small">Sem sugestões para este assunto.</p>'}<div class="grid2"><label>Pesquisar<input type="search" data-pbq></label><label>Assunto<select data-pbc><option value="">Todos</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></label></div><div class="row" data-pbl></div>`;
    campo.closest('label').before(caixa);
    const pesq = $('[data-pbq]', caixa), cat = $('[data-pbc]', caixa), lista = $('[data-pbl]', caixa);
    const filtrar = () => { const t = semAcentos(pesq.value), c = cat.value; lista.innerHTML = t || c ? rows.filter(r => (!c || r.category === c) && (!t || semAcentos(r.title + ' ' + r.body).includes(t))).slice(0, 12).map(r => `<button type="button" class="btn ghost" data-pbi="${r.id}">${esc(r.title)}</button>`).join('') || '<span class="muted small">Nada encontrado.</span>' : ''; };
    pesq.oninput = filtrar; cat.onchange = filtrar;
    caixa.addEventListener('click', e => { const b = e.target.closest('[data-pbi]'); if (!b) return; const r = rows.find(x => String(x.id) === b.dataset.pbi); campo.value = (campo.value.trim() ? campo.value.trim() + '\n\n' : '') + r.body; campo.focus(); });
  }

  /* ---------- Minhas mensagens: uma só caixa de atendimento ---------- */
  const caixaF = { filtro: 'falta', busca: '' };
  let conversaCom = null;
  const comGrupo = fn => { if (window.XiriGrupo) return fn(); const sc = document.createElement('script'); sc.src = '../jornada/grupo.js?v=51'; sc.onload = fn; sc.onerror = () => toast('Falta o ficheiro jornada/grupo.js.', true); document.head.appendChild(sc); };

  async function viewMensagens() {
    const erros = [];
    const ler = async (nome, p) => { const r = await p; if (r.error) { erros.push(nome + ': ' + r.error.message); return []; } return r.data || []; };
    const [apoio, msgs, membros, leads, enviadas, sessao] = await Promise.all([
      ler('Pedidos de apoio', sb.from('journey_support_requests').select('*').order('created_at', { ascending: false }).limit(300)),
      ler('Mensagens de membros', sb.from('mensagens').select('*').order('criada', { ascending: false }).limit(500)),
      ler('Membros', sb.rpc('admin_membros')),
      ler('Contactos novos', sb.from('contacts').select('*').eq('status', 'novo_lead').order('created_at', { ascending: false }).limit(200)),
      ler('Histórico de respostas enviadas', sb.from('respostas_enviadas').select('*').order('enviada', { ascending: false }).limit(200)),
      sb.auth.getSession()
    ]);
    const eu = sessao.data.session.user.id, emailDe = id => (membros.find(x => x.user_id === id) || {}).email || id;
    const fios = {};
    msgs.filter(m => m.de === eu || m.para === eu).forEach(m => (fios[m.de === eu ? m.para : m.de] ||= []).unshift(m));
    const itens = [
      ...apoio.map(a => ({ tipo: 'apoio', id: a.id, origem: 'Pedido de apoio', quem: a.email, assunto: a.subject, texto: a.message, data: a.created_at, falta: !a.resposta && !['resolvido', 'arquivado'].includes(a.status), dados: a })),
      ...Object.entries(fios).map(([id, f]) => ({ tipo: 'membro', id, origem: 'Área de membros', quem: emailDe(id), assunto: '', texto: f.at(-1).texto, data: f.at(-1).criada, falta: f.at(-1).de !== eu, dados: f })),
      ...leads.map(c => ({ tipo: 'contacto', id: c.id, origem: 'Contacto: ' + (c.origin || 'sem origem'), quem: c.name || c.email || c.phone, assunto: areaDe(c), texto: c.comportamento || c.email || c.phone || '', data: c.created_at, falta: true, dados: c })),
      ...enviadas.map(x => ({ tipo: 'enviada', id: x.id, origem: x.canal === 'email' ? 'Enviada por e-mail' : 'Enviada por WhatsApp', quem: x.destino, assunto: x.assunto || '', texto: x.texto, data: x.enviada, falta: false, dados: x }))
    ].sort((a, b) => String(b.data).localeCompare(String(a.data)));
    const FILTROS = [['falta', 'Por responder'], ['todas', 'Todas'], ['apoio', 'Apoio'], ['membro', 'Membros'], ['contacto', 'Contactos'], ['enviada', 'Enviadas']];
    const passa = (i, f) => f === 'todas' || (f === 'falta' ? i.falta : i.tipo === f);
    $('#view').innerHTML = `<h2>Minhas mensagens</h2>${erros.map(e => `<div class="panel warn">${esc(e)}</div>`).join('')}
      <div class="bar"><input id="cx-q" type="search" placeholder="Pesquisar pessoa, assunto ou texto" value="${esc(caixaF.busca)}"><button class="btn" type="button" id="grupo">Mensagem a vários membros</button>${membros.some(x => x.user_id !== eu) ? `<select id="cx-novo"><option value="">Nova conversa com um membro</option>${membros.filter(x => x.user_id !== eu).map(x => `<option value="${esc(x.user_id)}">${esc(x.email)}</option>`).join('')}</select>` : ''}</div>
      <div class="bar" id="cx-filtros"></div><div id="cx-lista"></div>`;
    const abrir = i => {
      if (i.tipo === 'contacto') return run(() => openContact(i.id));
      if (i.tipo === 'membro') { conversaCom = i.id; return run(() => abrirMembro(i.dados, eu, emailDe(i.id))); }
      if (i.tipo === 'apoio') return abrirApoio(i.dados);
      openModal(`<h2>${esc(i.assunto || 'Mensagem enviada')}</h2><p class="muted small">${esc(i.origem)} para ${esc(i.quem)} · ${dt(i.data)}</p><p style="white-space:pre-wrap">${esc(i.texto)}</p>`);
    };
    const desenhar = () => {
      $('#cx-filtros').innerHTML = FILTROS.map(([k, l]) => `<button type="button" class="btn${caixaF.filtro === k ? '' : ' ghost'}" data-f="${k}" aria-pressed="${caixaF.filtro === k}">${l} (${itens.filter(i => passa(i, k)).length})</button>`).join(' ');
      $$('#cx-filtros [data-f]').forEach(b => b.onclick = () => { caixaF.filtro = b.dataset.f; desenhar(); });
      const t = semAcentos(caixaF.busca), vis = itens.filter(i => passa(i, caixaF.filtro) && (!t || semAcentos([i.quem, i.assunto, i.texto, i.origem].join(' ')).includes(t)));
      $('#cx-lista').innerHTML = vis.map((i, n) => `<div class="panel click" data-n="${n}" tabindex="0" role="button"><b>${esc(i.quem)}</b> <span class="pill">${esc(i.origem)}</span> ${i.falta ? '<span class="pill pendente">Por responder</span>' : ''}<p class="muted small">${esc(i.assunto)}${i.assunto ? ' · ' : ''}${dt(i.data)}</p><p>${esc(String(i.texto || '').slice(0, 160))}</p></div>`).join('') || '<p class="muted">Sem mensagens nesta vista.</p>';
      $$('#cx-lista [data-n]').forEach(x => { x.onclick = () => abrir(vis[x.dataset.n]); x.onkeydown = e => { if (e.key === 'Enter') abrir(vis[x.dataset.n]); }; });
    };
    $('#cx-q').oninput = e => { caixaF.busca = e.target.value; desenhar(); };
    $('#grupo').onclick = () => comGrupo(() => window.XiriGrupo.abrir(sb, () => run(viewMensagens)));
    const novo = $('#cx-novo'); if (novo) novo.onchange = () => { if (novo.value) { conversaCom = novo.value; run(() => abrirMembro(fios[novo.value] || [], eu, emailDe(novo.value))); } };
    desenhar();
  }

  async function abrirMembro(fio, eu, email) {
    const para = conversaCom;
    openModal(`<h2>${esc(email)}</h2><p class="muted small">Origem: área de membros</p><div id="fio" class="tl">${fio.map(x => `<p><small>${x.de === eu ? 'Eu' : esc(email)} · ${dt(x.criada)}</small><br>${x.anexo ? `<span data-anexo="${esc(x.anexo)}" data-tipo="${esc(x.anexo_tipo)}"></span>` : ''}${esc(x.texto)}</p>`).join('') || '<p class="muted">Sem mensagens anteriores.</p>'}</div>
      <form id="msg"><label>Resposta<textarea name="texto" rows="4" required maxlength="2000"></textarea></label><button class="btn" type="submit">Enviar na área de membros</button><p id="msg-estado" role="status"></p></form>`);
    comGrupo(() => window.XiriGrupo.anexos(sb, $('#modal-body')));
    const f = $('#msg'), b = $('button[type=submit]', f);
    f.onsubmit = e => { e.preventDefault(); run(async () => {
      b.disabled = true;
      const { error } = await sb.from('mensagens').insert({ para, texto: val(f, 'texto') });
      if (error) { b.disabled = false; $('#msg-estado').textContent = 'Não enviada: ' + error.message; return; }
      toast('Enviada.'); closeModal(); go('mensagens'); }); };
    await sb.from('mensagens').update({ lida: true }).eq('de', para).eq('para', eu);
    await playbookNa(el(f, 'texto'), fio.filter(x => x.de !== eu).slice(-3).map(x => x.texto).join(' '));
  }

  function abrirApoio(r, volta = () => go('mensagens')) {
    openModal(`<h2>${esc(r.subject)}</h2><p class="muted small">${esc(r.email)} · ${dt(r.created_at)} · Origem: pedido de apoio (${r.area === 'clubi' ? 'CLUBI' : 'A Jornada do Criador'})</p>
      <div class="panel"><p style="white-space:pre-wrap">${esc(r.message)}</p>${r.attachment_path ? '<button type="button" class="btn ghost" id="ap-anexo">Ver anexo</button>' : ''}</div>
      ${r.resposta ? `<div class="panel note"><p class="muted small">Resposta anterior${r.respondido_em ? ' · ' + dt(r.respondido_em) : ''}</p><p style="white-space:pre-wrap">${esc(r.resposta)}</p></div>` : ''}
      <form id="ap-resp"><label>Resposta<textarea name="resposta" rows="5" required></textarea></label><button class="btn" type="submit">Enviar por e-mail e área de membros</button><p class="estado-envio" role="status"></p></form>
      <form id="support-edit"><label>Estado<select name="status">${opts([['novo', 'Novo'], ['em_analise', 'Em análise'], ['resolvido', 'Resolvido'], ['arquivado', 'Arquivado']], r.status)}</select></label><label>Nota interna<textarea name="admin_note" rows="3">${esc(r.admin_note || '')}</textarea></label><button class="btn ghost" type="submit">Guardar estado</button></form>`);
    const anexo = $('#ap-anexo'); if (anexo) anexo.onclick = () => run(async () => { const { data, error } = await sb.storage.from('support-attachments').createSignedUrl(r.attachment_path, 120); if (error) throw error; window.open(data.signedUrl, '_blank'); });
    const f = $('#ap-resp');
    f.onsubmit = e => { e.preventDefault(); run(async () => {
      if (!confirm('Enviar esta resposta a ' + r.email + '?')) return;
      const b = $('button[type=submit]', f), p = $('.estado-envio', f); b.disabled = true; p.textContent = 'A enviar…';
      const { ok, j } = await chamar('/api/responder-apoio', { id: r.id, resposta: val(f, 'resposta') }); b.disabled = false;
      p.textContent = !ok ? 'Não enviada. ' + (j.erro || '') : j.email ? 'Enviada por e-mail e visível na conta do membro.' : 'Guardada na conta do membro, mas o e-mail não saiu. ' + (j.motivo || '');
      if (ok) f.reset(); }); };
    $('#support-edit').onsubmit = e => { e.preventDefault(); run(async () => { await q(sb.from('journey_support_requests').update({ status: val(e.target, 'status'), admin_note: el(e.target, 'admin_note').value.trim() || null, updated_at: new Date().toISOString() }).eq('id', r.id)); toast('Pedido actualizado.'); closeModal(); volta(); }); };
    run(() => playbookNa(el(f, 'resposta'), 'jornada ' + r.subject + ' ' + r.message));
  }

  async function openSupport(r){
    let image='';if(r.attachment_path){const signed=await sb.storage.from('support-attachments').createSignedUrl(r.attachment_path,600);if(!signed.error&&signed.data?.signedUrl)image=`<p><a href="${esc(signed.data.signedUrl)}" target="_blank" rel="noopener">Abrir imagem anexada</a></p><img src="${esc(signed.data.signedUrl)}" alt="Anexo do participante" style="max-width:100%;max-height:420px;border-radius:14px">`;}
    openModal(`<h2>${esc(r.subject)}</h2><p class="muted small">${esc(r.email)} · ${dt(r.created_at)}</p><div class="panel"><p style="white-space:pre-wrap">${esc(r.message)}</p>${image}</div><form id="support-edit"><label>Estado<select name="status">${opts([['novo','Novo'],['em_analise','Em análise'],['resolvido','Resolvido'],['arquivado','Arquivado']],r.status)}</select></label><label>Nota interna<textarea name="admin_note" rows="4">${esc(r.admin_note||'')}</textarea></label><button class="btn" type="submit">Guardar</button></form>`);
    $('#support-edit').addEventListener('submit',e=>{e.preventDefault();run(async()=>{await q(sb.from('journey_support_requests').update({status:val(e.target,'status'),admin_note:el(e.target,'admin_note').value.trim()||null,updated_at:new Date().toISOString()}).eq('id',r.id));toast('Pedido actualizado.');closeModal();go('apoio');});});
  }

  /* ---------- Encomendas ---------- */
  function ordersTable(list) {
    return `<div class="wrap-x"><table><thead><tr><th>Ref.</th><th>Cliente</th><th>Produto</th><th>Qtd.</th><th>Valor</th><th>Estado</th><th>Pagamento</th></tr></thead><tbody>${list.map(o => `<tr class="click" data-o="${o.id}"><td><b>${esc(o.ref)}</b></td><td>${esc((o.contacts || {}).name || '—')}</td><td>${esc((o.products || {}).name || '')}</td><td>${esc(o.quantity == null ? '' : o.quantity)}</td><td>${kz(o.amount_kz)}</td><td>${pill(ORDER_ST, o.status)}</td><td>${pill(PAY_ST, o.payment_status)}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">Sem encomendas.</td></tr>'}</tbody></table></div>`;
  }
  function bindOrderRows(root) { $$('tr[data-o]', root || $('#view')).forEach(tr => tr.addEventListener('click', () => run(() => openOrder(tr.dataset.o)))); }

  async function viewEncomendas(kind) {
    ordKind = kind || 'book';
    const all = await q(sb.from('orders').select('*,contacts(name,phone),products(name,kind)').order('created_at', { ascending: false }).limit(1000));
    const rows = all.filter(o => ((o.products || {}).kind || 'book') === ordKind);
    $('#view').innerHTML = `<h2>${ordKind === 'journey' ? 'Compras em Angola — A Jornada do Criador' : 'Encomendas — Judas Tem Depressão'}</h2><p class="muted small">${ordKind === 'journey' ? 'Pagamentos por referência. Ao confirmar o pagamento podes conceder o acesso à Jornada.' : 'Encomendas do livro: pagamento, entrega e levantamento.'}</p><div class="bar"><input id="s" placeholder="Pesquisar referência ou cliente"><select id="st">${opts(ORDER_ST, '', 'Todos os estados')}</select><select id="ps">${opts(PAY_ST, '', 'Todos os pagamentos')}</select><button class="btn" id="new">Nova encomenda</button></div><div id="tbl"></div>`;
    const draw = () => {
      const s = $('#s').value.toLowerCase(), st = $('#st').value, ps = $('#ps').value;
      $('#tbl').innerHTML = ordersTable(rows.filter(o => (!st || o.status === st) && (!ps || o.payment_status === ps) && (!s || (o.ref + ' ' + ((o.contacts || {}).name || '')).toLowerCase().includes(s))));
      bindOrderRows($('#tbl'));
    };
    ['s', 'st', 'ps'].forEach(i => $('#' + i).addEventListener('input', draw)); $('#new').addEventListener('click', () => run(() => openNewOrder(undefined, ordKind)));
    draw();
    barraMassa($('#tbl'), () => $$('#tbl tr[data-o]'), d => (rows.find(o => String(o.id) === d.dataset.o) || {}).contact_id);
  }

  async function openOrder(id) {
    const [o, ded, pb] = await Promise.all([
      q(sb.from('orders').select('*,contacts(id,name,phone,email),products(name,kind)').eq('id', id).single()),
      q(sb.from('dedications').select('*').eq('order_id', id).order('position')),
      q(sb.from('playbook').select('body').eq('slug', 'pagamento-referencia').maybeSingle())
    ]);
    const c = o.contacts || {}, kind = (o.products || {}).kind;
    const dmap = {}; ded.forEach(d => { dmap[d.position] = d; });
    const dedRows = Array.from({ length: o.quantity }, (_, i) => { const n = i + 1, d = dmap[n] || {}; return `<div class="panel" data-pos="${n}"><b>Exemplar ${n}</b><label><input type="checkbox" name="nod${n}" ${d.no_dedication ? 'checked' : ''} style="width:auto"> Sem dedicatória</label><div class="grid2"><label>Nome<input name="rn${n}" value="${esc(d.recipient_name)}"></label><label>Mensagem<input name="ms${n}" value="${esc(d.message)}"></label></div></div>`; }).join('');
    const msg = ((pb && pb.body) || 'Referência de pagamento da encomenda {ref}: {referencia}. Valor: {valor} Kz.').replace(/\{ref\}/g, o.ref).replace(/\{referencia\}/g, o.payment_reference || '[referência]').replace(/\{valor\}/g, o.amount_kz == null ? '[valor]' : new Intl.NumberFormat('pt-PT').format(o.amount_kz));
    const waNum = window.XiriNumero(c.phone);
    openModal(`<h2>${esc(o.ref)}</h2><p class="muted small">${esc((o.products || {}).name)} · ${esc(c.name || '')} ${waNum ? `· <a href="https://wa.me/${waNum}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</p>
      <p>${pill(ORDER_ST, o.status)} ${pill(PAY_ST, o.payment_status)}</p>
      <h3>Dados</h3><form id="fd"><div class="grid2"><label>Quantidade<input name="quantity" type="number" min="1" max="50" value="${o.quantity}"></label><label>Valor total (Kz)<input name="amount" type="number" min="0" step="0.01" value="${o.amount_kz == null ? '' : o.amount_kz}"></label>
      <label>Entrega<select name="delivery">${opts(DELIV, o.delivery_method, '—')}</select></label></div><label>Dados de entrega ou levantamento<textarea name="details">${esc(o.delivery_details)}</textarea></label><button class="btn" type="submit">Guardar dados</button></form>
      <h3>Dedicatórias</h3><form id="fded">${dedRows}<button class="btn" type="submit">Guardar dedicatórias</button></form>
      <h3>Pagamento por referência</h3><div class="panel"><form id="fref" class="row"><label style="flex:1;margin:0">Referência de pagamento enviada ao cliente<input name="ref" value="${esc(o.payment_reference)}" ${o.payment_status === 'pago' ? 'disabled' : ''}></label><button class="btn" type="submit" ${o.payment_status === 'pago' ? 'disabled' : ''}>Registar referência enviada</button></form>
      <p class="hint">É a referência emitida para o cliente pagar. Não é a referência interna (${esc(o.ref)}). Um comprovativo enviado pelo cliente não confirma o pagamento: confirma tu quando o dinheiro estiver na conta.</p>
      <div class="msgbox" id="msg">${esc(msg)}</div><div class="row"><button class="btn ghost" id="copy">Copiar mensagem</button>${waNum ? `<a class="btn ghost" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${waNum}?text=${encodeURIComponent(msg)}">Enviar por WhatsApp</a>` : ''}${waNum && o.payment_status !== 'pago' && o.status !== 'cancelado' ? `<a class="btn ghost" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${waNum}?text=${encodeURIComponent(`Olá! Ficou uma encomenda por concluir (${o.ref}). Já fizeste o pagamento? Se sim, envia o comprovativo. Se precisares de ajuda, responde a esta mensagem.`)}">Perguntar se já pagou</a>` : ''}</div>
      <div class="row" style="margin-top:14px"><button class="btn" id="paid" ${o.payment_status === 'pago' ? 'disabled' : ''}>Confirmar pagamento</button><button class="btn red" id="refund" ${o.payment_status !== 'pago' ? 'disabled' : ''}>Marcar reembolsado</button></div>
      ${o.payment_confirmed_at ? `<p class="hint">Pagamento confirmado em ${dt(o.payment_confirmed_at)}.</p>` : ''}</div>
      ${kind === 'journey' ? `<h3>Acesso à Jornada</h3><div class="panel"><form id="fg" class="row"><label style="flex:1;margin:0">E-mail do comprador<input name="email" type="email" value="${esc(c.email)}" required></label><button class="btn" type="submit">Adicionar novo perfil e conceder acesso</button></form><p class="hint">Só funciona depois de o pagamento estar confirmado. Cria o perfil (ou localiza-o), concede o acesso e envia o e-mail.</p></div>` : ''}
      <h3>Estado da encomenda</h3><form id="fs" class="row"><select name="status" style="width:auto">${opts(ORDER_ST, o.status)}</select><button class="btn" type="submit">Actualizar estado</button><button class="btn red" type="button" id="cancel" ${o.status === 'cancelado' ? 'disabled' : ''}>Cancelar encomenda</button></form>${o.cancel_reason ? `<p class="hint">Motivo do cancelamento: ${esc(o.cancel_reason)}</p>` : ''}`);
    const again = () => openOrder(id);
    $('#fd').addEventListener('submit', e => { e.preventDefault(); run(async () => { await q(sb.from('orders').update({ quantity: Number(val(e.target, 'quantity')), amount_kz: num(val(e.target, 'amount')), delivery_method: val(e.target, 'delivery') || null, delivery_details: val(e.target, 'details') || null }).eq('id', id)); toast('Guardado.'); again(); }); });
    $('#fded').addEventListener('submit', e => { e.preventDefault(); run(async () => {
      const rows = Array.from({ length: o.quantity }, (_, i) => { const n = i + 1, no = val(e.target, 'nod' + n); return { order_id: id, position: n, no_dedication: no, recipient_name: no ? null : (val(e.target, 'rn' + n) || null), message: no ? null : (val(e.target, 'ms' + n) || null) }; });
      const bad = rows.find(r => !r.no_dedication && !r.recipient_name);
      if (bad) { toast(`Exemplar ${bad.position}: indica o nome ou marca «Sem dedicatória».`, true); return; }
      await q(sb.from('dedications').upsert(rows, { onConflict: 'order_id,position' })); toast('Dedicatórias guardadas.');
    }); });
    $('#fref').addEventListener('submit', e => { e.preventDefault(); run(async () => { const r = val(e.target, 'ref'); if (!r) { toast('Escreve a referência.', true); return; } await q(sb.from('orders').update({ payment_reference: r, payment_status: 'referencia_enviada', status: 'a_aguardar_pagamento' }).eq('id', id)); toast('Referência registada. Estado: a aguardar pagamento.'); again(); }); });
    $('#copy').addEventListener('click', () => { navigator.clipboard.writeText($('#msg').textContent).then(() => toast('Mensagem copiada.')); });
    $('#paid').addEventListener('click', () => run(async () => {
      if (!confirm(`Confirmas que recebeste o pagamento da encomenda ${o.ref}?`)) return;
      await q(sb.from('orders').update({ payment_status: 'pago', status: 'pago' }).eq('id', id)); toast('Pagamento confirmado.');
      if (kind === 'journey' && c.email && confirm('Conceder agora o acesso à Jornada a ' + c.email + '?')) await grant(c.email, c.name, o.ref);
      again();
    }));
    $('#refund').addEventListener('click', () => run(async () => { if (!confirm('Marcar esta encomenda como reembolsada?')) return; await q(sb.from('orders').update({ payment_status: 'reembolsado', status: 'cancelado', cancel_reason: 'Reembolsada' }).eq('id', id)); toast('Marcada como reembolsada.' + (kind === 'journey' ? ' Revoga também o acesso no separador Acessos Jornada.' : '')); again(); }));
    if ($('#fg')) $('#fg').addEventListener('submit', e => { e.preventDefault(); run(async () => { await grant(val(e.target, 'email'), c.name, o.ref); again(); }); });
    $('#fs').addEventListener('submit', e => { e.preventDefault(); run(async () => { await q(sb.from('orders').update({ status: val(e.target, 'status') }).eq('id', id)); toast('Estado actualizado.'); again(); }); });
    $('#cancel').addEventListener('click', () => run(async () => { const r = prompt('Motivo do cancelamento:'); if (r === null) return; await q(sb.from('orders').update({ status: 'cancelado', cancel_reason: r.trim() || 'Sem motivo indicado' }).eq('id', id)); toast('Encomenda cancelada.'); again(); }));
  }

  /* ---------- Produtos ---------- */
  async function viewProdutos() {
    const rows = await q(sb.from('products').select('*').order('name'));
    $('#view').innerHTML = `<h2>Produtos</h2><div class="bar"><button class="btn" id="new">Novo produto</button></div><div class="wrap-x"><table><thead><tr><th>Nome</th><th>Tipo</th><th>Prefixo</th><th>Preço</th><th>ID Hotmart</th><th>Activo</th></tr></thead><tbody>${rows.map(p => `<tr class="click" data-p="${p.id}"><td>${esc(p.name)}</td><td>${esc(p.kind === 'book' ? 'Livro' : 'Jornada')}</td><td>${esc(p.ref_prefix)}</td><td>${kz(p.price_kz)}</td><td>${esc(p.hotmart_product_id || '—')}</td><td>${p.active ? 'Sim' : 'Não'}</td></tr>`).join('')}</tbody></table></div><p class="hint">Sem o identificador Hotmart preenchido, as compras da Hotmart não são ligadas a este produto. Criar o produto aqui não faz a Hotmart enviar eventos: o webhook tem de ser configurado na própria Hotmart.</p>`;
    const form = p => `<form id="f"><div class="grid2"><label>Nome<input name="name" required value="${esc(p.name)}"></label><label>Identificador (slug)<input name="slug" required pattern="[a-z0-9-]+" value="${esc(p.slug)}"></label>
      <label>Tipo<select name="kind"><option value="book"${p.kind === 'book' ? ' selected' : ''}>Livro</option><option value="journey"${p.kind === 'journey' ? ' selected' : ''}>Jornada</option></select></label><label>Prefixo da referência (2 a 5 letras maiúsculas)<input name="prefix" required pattern="[A-Z]{2,5}" value="${esc(p.ref_prefix)}"></label>
      <label>Preço (Kz)<input name="price" type="number" min="0" step="0.01" value="${p.price_kz == null ? '' : p.price_kz}"></label><label>Identificador do produto na Hotmart<input name="hotmart" value="${esc(p.hotmart_product_id)}"></label></div>
      <label>Link de checkout<input name="checkout" value="${esc(p.checkout_url)}"></label><label>Juntar imagem ou vídeo (entra no texto como link público)<input type="file" data-anexo accept="image/*,video/mp4"></label><label><input type="checkbox" name="active" ${p.active !== false ? 'checked' : ''} style="width:auto"> Activo</label><button class="btn" type="submit">Guardar</button></form>`;
    const save = id => e => { e.preventDefault(); run(async () => { const f = e.target, row = { name: val(f, 'name'), slug: val(f, 'slug'), kind: val(f, 'kind'), ref_prefix: val(f, 'prefix'), price_kz: num(val(f, 'price')), hotmart_product_id: val(f, 'hotmart') || null, checkout_url: val(f, 'checkout') || null, active: val(f, 'active') }; await q(id ? sb.from('products').update(row).eq('id', id) : sb.from('products').insert(row)); toast('Guardado.'); closeModal(); go('produtos'); }); };
    $('#new').addEventListener('click', () => { openModal('<h2>Novo produto</h2>' + form({})); $('#f').addEventListener('submit', save(null)); });
    $$('tr[data-p]').forEach(tr => tr.addEventListener('click', () => { const p = rows.find(x => x.id === tr.dataset.p); openModal('<h2>Editar produto</h2>' + form(p)); $('#f').addEventListener('submit', save(p.id)); }));
  }

  /* ---------- Playbook ---------- */
  async function viewPlaybook(re, nomeArea, categoria) {
    const rows = (await q(sb.from('playbook').select('*').order('sort').order('title'))).filter(r => !re || re.test(r.category));
    $('#view').innerHTML = `<h2>Playbook ${nomeArea || 'geral'}</h2><p class="muted small">Respostas e procedimentos que podes copiar e adaptar. Não são enviados automaticamente. Em «Pagamento por referência» usa {ref}, {referencia} e {valor}.</p><div class="bar"><input id="pb-q" type="search" placeholder="Pesquisar respostas"><select id="pb-c"><option value="">Todas as categorias</option>${[...new Set(rows.map(r => r.category))].map(c => `<option>${esc(c)}</option>`).join('')}</select><button class="btn" id="new">Nova resposta</button></div>${rows.map(r => `<div class="panel" data-pb="${r.id}"><div class="row"><b>${esc(r.title)}</b><span class="pill">${esc(r.category)}</span>${r.active ? '' : '<span class="pill cancelado">Inactiva</span>'}</div><div class="msgbox">${esc(r.body)}</div><button class="btn ghost" data-copy="${r.id}">Copiar</button> <button class="btn ghost" data-edit="${r.id}">Editar</button></div>`).join('')}`;
    const form = r => `<form id="f"><div class="grid2"><label>Título<input name="title" required value="${esc(r.title)}"></label><label>Categoria (produto, serviço ou assunto)<input name="category" required list="pb-cats" value="${esc(r.category)}"><datalist id="pb-cats"><option>WhatsApp</option><option>WhatsApp · Membros especiais</option><option>Jornada do Criador</option><option>Livro</option><option>Design</option><option>Direcção criativa</option><option>Apoio técnico</option><option>Vendas</option></datalist></label><label>Identificador<input name="slug" required pattern="[a-z0-9-]+" value="${esc(r.slug)}"></label><label>Ordem<input name="sort" type="number" value="${r.sort || 0}"></label></div><label>Texto<textarea name="body" required style="min-height:140px">${esc(r.body)}</textarea></label><label><input type="checkbox" name="active" ${r.active !== false ? 'checked' : ''} style="width:auto"> Activa</label><button class="btn" type="submit">Guardar</button></form>`;
    const save = id => e => { e.preventDefault(); run(async () => { const f = e.target, row = { temporada: Number(val(f, 'temporada') || 1), title: val(f, 'title'), category: val(f, 'category'), slug: val(f, 'slug'), sort: Number(val(f, 'sort') || 0), body: el(f, 'body').value, active: val(f, 'active') }; await q(id ? sb.from('playbook').update(row).eq('id', id) : sb.from('playbook').insert(row)); toast('Guardado.'); closeModal(); go('playbook'); }); };
    const produtos = (await q(sb.from('products').select('name'))).map(p => p.name).filter(n => !re || re.test(n));
    if (categoria && categoria !== CAT_ESP && !produtos.length) produtos.push(categoria);
    // Anexo: sobe para o armazenamento do site e junta o endereço ao fim da mensagem.
    $('#modal-body').onchange = e => { const inp = e.target.closest('[data-anexo]'); if (!inp || !inp.files[0]) return; run(async () => {
      const file = inp.files[0], caminho = 'site/' + Date.now() + '.' + file.name.split('.').pop().toLowerCase();
      toast('A enviar o ficheiro…'); const { error } = await sb.storage.from('site-media').upload(caminho, file); if (error) throw error;
      const t = el($('#f'), 'body'); t.value = (t.value.trim() + '\n\n' + sb.storage.from('site-media').getPublicUrl(caminho).data.publicUrl).trim(); toast('Link junto ao texto. Falta guardar.');
    }); };
    const atalhos = document.createElement('div'); atalhos.className = 'panel';
    atalhos.innerHTML = '<p><b>Playbook por produto ou oferta</b></p>';
    produtos.forEach(nome => {
      const tem = rows.some(r => r.category === nome), b = document.createElement('button');
      b.type = 'button'; b.className = tem ? 'btn ghost' : 'btn'; b.style.margin = '0 6px 6px 0'; b.textContent = (tem ? 'Ver: ' : 'Criar: ') + nome;
      b.onclick = () => {
        if (tem) { $('#pb-c').value = nome; $('#pb-c').onchange(); return; }
        openModal('<h2>Novo playbook</h2>' + form({ title: 'Playbook · ' + nome, category: nome, slug: 'playbook-' + semAcentos(nome).replace(/[^a-z0-9]+/g, '-'), active: true, body: `OFERTA\n[o que inclui e preço]\n\nPARA QUEM É\n\n1. PRIMEIRA ABORDAGEM\nOlá [nome], vi que te interessaste por ${nome}. O que te chamou a atenção?\n\n2. PERGUNTAS\n\n3. OBJECÇÕES E RESPOSTAS\n\n4. FECHO\n\n5. SEGUIMENTO (dia 1, 3 e 7)` }));
        $('#f').addEventListener('submit', save(null));
      };
      atalhos.append(b);
    });
    $('#view .bar').before(atalhos);
    $('#new').addEventListener('click', () => { openModal('<h2>Nova resposta</h2>' + form({ category: categoria })); $('#f').addEventListener('submit', save(null)); });
    $$('[data-edit]').forEach(b => b.addEventListener('click', () => { const r = rows.find(x => x.id === b.dataset.edit); openModal('<h2>Editar resposta</h2>' + form(r)); $('#f').addEventListener('submit', save(r.id)); }));
    const filtrar = () => { const t = semAcentos($('#pb-q').value), c = $('#pb-c').value; $$('[data-pb]').forEach(d => { const r = rows.find(x => String(x.id) === d.dataset.pb); d.hidden = !((!c || r.category === c) && (!t || semAcentos(r.title + ' ' + r.body).includes(t))); }); };
    $('#pb-q').oninput = filtrar; $('#pb-c').onchange = filtrar;
    $$('[data-edit]').forEach(b => { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn ghost'; x.textContent = 'Eliminar'; x.onclick = () => run(() => confirmDelete('playbook', b.dataset.edit, 'esta resposta', () => go('playbook'))); b.after(x); });
    $$('[data-copy]').forEach(b => b.addEventListener('click', () => { const r = rows.find(x => x.id === b.dataset.copy); navigator.clipboard.writeText(r.body).then(() => toast('Copiado.')); }));
  }

  /* ---------- Histórico ---------- */
  async function viewHistorico() {
    const [log, profs] = await Promise.all([q(sb.from('audit_log').select('*').order('at', { ascending: false }).limit(200)), q(sb.from('profiles').select('id,email'))]);
    const pm = {}; profs.forEach(p => { pm[p.id] = p.email; });
    const sum = d => { const x = d || {}; return [x.status_de && `estado: ${x.status_de} para ${x.status_para}`, x.pagamento_de && `pagamento: ${x.pagamento_de} para ${x.pagamento_para}`, x.changed && 'campos: ' + x.changed.join(', '), x.ref && 'ref: ' + x.ref, x.reference && 'ref: ' + x.reference].filter(Boolean).join(' · '); };
    $('#view').innerHTML = `<h2>Histórico de actividade</h2><p class="muted small">Últimas 200 acções. Não pode ser editado nem apagado pelo painel.</p><div class="wrap-x"><table><thead><tr><th>Quando</th><th>Quem</th><th>Acção</th><th>Onde</th><th>Detalhes</th></tr></thead><tbody>${log.map(l => `<tr><td>${dt(l.at)}</td><td>${esc(pm[l.actor] || (l.actor ? l.actor.slice(0, 8) : 'sistema'))}</td><td>${esc(l.action)}</td><td>${esc(l.entity)}</td><td class="small">${esc(sum(l.details))}</td></tr>`).join('')}</tbody></table></div>`;
  }

  async function backup() {
    const tabelas = 'contacts interactions orders products dedications playbook profiles admins audit_log journey_entitlements journey_chapters journey_modules journey_settings journey_map_drafts journey_map_published journey_map_notes journey_map_comments journey_support_requests library_items library_favorites portfolio_items webhook_events cupoes codigos_partilha indicacoes convites crias cupoes_pessoais natal_lista site_conteudo mensagens respostas_enviadas social progresso'.split(' ');
    const dados = { data: new Date().toISOString(), falhas: [] };
    for (const t of tabelas) {
      const linhas = [];
      for (let i = 0; ; ) { const { data, error } = await sb.from(t).select('*').range(i, i + 999); if (error) { dados.falhas.push(t); break; } if (!data.length) break; linhas.push(...data); i += data.length; }
      dados[t] = linhas;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(dados)], { type: 'application/json' })); a.download = 'xirimbimbi-backup-' + dados.data.slice(0, 10) + '.json'; a.click();
    toast(dados.falhas.length ? 'Cópia incompleta. Falharam: ' + dados.falhas.join(', ') : 'Cópia descarregada.', dados.falhas.length > 0);
  }

  /* ---------- Segurança ---------- */


  /* ======================================================================
     v13 — Gestão de conteúdos da Jornada, imagens e integrações
     Tudo o que é marcado como «Publicado» aparece na área do participante.
     ====================================================================== */
  const BUCKET = 'site-media';
  const CATS = [['filmes', 'Filmes'], ['series', 'Séries'], ['reels', 'Reels'], ['livros', 'Livros'], ['musica', 'Música'], ['artes_plasticas', 'Artes plásticas'], ['outras', 'Outras']];
  const pubPill = p => `<span class="pill ${p ? 'active' : 'pendente'}">${p ? 'Publicado' : 'Rascunho'}</span>`;
  const soft = p => Promise.resolve(p).then(r => (r.error ? null : r.data), () => null);
  const MIGRATION_MSG = 'Falta executar a migração database/jornada-v13-conteudos.sql no Supabase (SQL Editor). Até lá, algumas opções não gravam.';
  const migrationBanner = on => (on ? `<div class="panel warn"><b>Migração por executar.</b> ${esc(MIGRATION_MSG)}</div>` : '');
  const previewBar = () => `<div class="panel note"><b>Como funciona:</b> só aparece na área do participante o que estiver marcado como <b>Publicado</b>. Os rascunhos ficam apenas aqui. <a href="../jornada/?preview=1" target="_blank" rel="noopener">Ver como o participante vê</a></div>`;
  const linksToLines = a => (Array.isArray(a) ? a : []).map(x => (typeof x === 'string' ? x : ((x.title && x.title !== (x.url || x.href) ? x.title + ' | ' : '') + (x.url || x.href || '')))).join('\n');
  const linesToLinks = t => String(t || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [a, b] = l.split('|').map(s => s.trim()); return b ? { title: a, url: b } : { title: a, url: a }; }).filter(x => /^https?:\/\//i.test(x.url));
  const thumb = u => (u ? `<img class="thumb" src="${esc(u)}" alt="" loading="lazy">` : '<span class="thumb none">—</span>');
  const nextSort = rows => (rows.reduce((m, r) => Math.max(m, Number(r.sort) || 0), 0) + 10);

  /* ---------- Imagens ---------- */
  async function toBlob(file, max = 1600) {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/webp', 0.85));
    return b && b.type === 'image/webp' ? b : new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
  }
  async function uploadImage(file, folder) {
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) throw new Error('Escolhe uma imagem PNG, JPG ou WebP.');
    const blob = await toBlob(file), ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
    if (error) {
      if (/bucket|not found|policy|row-level|permission/i.test(error.message || '')) throw new Error('O armazenamento de imagens ainda não está activo. Executa database/jornada-v13-conteudos.sql no Supabase, ou cola o endereço (https://…) de uma imagem.');
      throw error;
    }
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }
  const imgField = (name, label, value, folder) => `<div class="imgf" data-folder="${folder}"><span class="lbl">${esc(label)}</span><div class="imgf-row"><div class="imgf-prev">${value ? `<img src="${esc(value)}" alt="">` : '<em>Sem imagem</em>'}</div><div class="imgf-ctl"><input type="file" accept="image/png,image/jpeg,image/webp" class="imgf-file" aria-label="Carregar imagem"><input name="${name}" type="url" placeholder="ou cola o endereço da imagem (https://…)" value="${esc(value)}"><button type="button" class="btn ghost imgf-clear">Remover imagem</button></div></div><p class="hint imgf-msg" aria-live="polite"></p></div>`;
  function bindImgFields(root, mudou) {
    $$('.imgf', root).forEach(w => {
      const inp = $('input[type=url]', w), prev = $('.imgf-prev', w), msg = $('.imgf-msg', w);
      const show = () => { prev.innerHTML = inp.value ? `<img src="${esc(inp.value)}" alt="">` : '<em>Sem imagem</em>'; };
      inp.addEventListener('change', show);
      $('.imgf-clear', w).addEventListener('click', () => { inp.value = ''; show(); msg.textContent = ''; mudou?.(inp, msg); });
      if (mudou) inp.addEventListener('change', () => mudou(inp, msg));
      $('.imgf-file', w).addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        msg.className = 'hint imgf-msg'; msg.textContent = 'A enviar a imagem…';
        try { inp.value = await uploadImage(f, w.dataset.folder); show(); msg.textContent = 'Imagem carregada. Carrega em «Guardar» para a aplicar.'; mudou?.(inp, msg); }
        catch (er) { msg.className = 'hint imgf-msg danger'; msg.textContent = friendly(er); }
        e.target.value = '';
      });
    });
  }
  const confirmDelete = async (table, id, what, after) => {
    if (!confirm(`Eliminar ${what}? Esta acção não pode ser anulada.`)) return;
    await q(sb.from(table).delete().eq('id', id)); toast('Eliminado.'); after();
  };

  /* ---------- A Série: cartão Hotmart + capítulos ---------- */
  async function viewSerie(chId) {
    if (chId) return viewCapitulo(chId);
    const [chs, mods, sett] = await Promise.all([q(sb.from('journey_chapters').select('*').order('sort')), q(sb.from('journey_modules').select('id,chapter_id,published')), soft(sb.from('journey_settings').select('*'))]);
    const S = {}; (sett || []).forEach(r => { S[r.key] = r.value; });
    $('#view').innerHTML = `<h2>A Série</h2>${migrationBanner(sett === null)}${previewBar()}
      <div class="panel"><h3 style="margin-top:0">Cartão da série (Hotmart)</h3><p class="hint" style="margin-top:0">É o cartão que o participante vê no início da área reservada, com imagem de pré-visualização e a ligação para a série.</p>
      <form id="fs"><div class="grid2"><label>Título<input name="title" value="${esc(S.series_title)}" placeholder="A Série"></label></div>
      <label>Texto curto<textarea name="text" rows="2">${esc(S.series_text)}</textarea></label>${imgField('image', 'Imagem de pré-visualização', S.series_image, 'serie')}
      <button class="btn" type="submit">Guardar cartão</button></form></div>
      <div class="panel"><h3 style="margin-top:0">Fotografias da área de membros</h3><p class="hint" style="margin-top:0">Deixa vazio para usar as fotografias do código.</p><form id="ff">${imgField('foto_entrada', 'Fundo da entrada (computador, horizontal)', S.foto_entrada, 'serie')}${imgField('foto_entrada_tel', 'Fundo da entrada (telemóvel, vertical)', S.foto_entrada_tel, 'serie')}${imgField('foto_despedida', 'Fundo da despedida (cancelamento)', S.foto_despedida, 'serie')}<button class="btn" type="submit">Guardar fotografias</button></form></div>
      <div class="panel"><h3 style="margin-top:0">Temporadas</h3><p class="hint" style="margin-top:0">A temporada de cada capítulo escolhe-se dentro do capítulo. Da 2 em diante, só entra quem tiver acesso.</p>
      <form id="ft"><div class="grid2"><label>Temporada<input name="numero" type="number" min="2" value="2" required></label><label>ID do produto na Hotmart<input name="produto" required></label><label>Ligação de compra (https)<input name="link" type="url" placeholder="Para quem ainda não tem a temporada"></label></div><button class="btn" type="submit">Ligar à Hotmart</button></form>
      <form id="fa"><div class="grid2"><label>Temporada<input name="numero" type="number" min="2" value="2" required></label><label>E-mail do membro<input name="email" type="email" required></label></div><button class="btn" type="submit">Dar acesso</button></form></div>
      <h3>Capítulos</h3><div class="bar"><button class="btn" id="nc">Novo capítulo</button></div>
      ${chs.length ? `<div class="wrap-x"><table><thead><tr><th>Ordem</th><th>Capa</th><th>Capítulo</th><th>Módulos publicados</th><th>Estado</th></tr></thead><tbody>${chs.map(c => { const m = mods.filter(x => x.chapter_id === c.id); return `<tr class="click" data-ch="${c.id}"><td>${esc(c.sort)}</td><td>${thumb(c.cover_url)}</td><td><b>${esc(c.title)}</b><br><span class="muted small">${esc(c.summary || '')}</span></td><td>${m.filter(x => x.published).length} / ${m.length}</td><td>${pubPill(c.published)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="panel"><p class="muted">Ainda não há capítulos. Cria o primeiro com «Novo capítulo».</p></div>'}`;
    bindImgFields($('#fs'));
    bindImgFields($('#ff'));
    $('#ft').addEventListener('submit', e => { e.preventDefault(); run(async () => { const f = e.target;
      await q(sb.from('temporadas').upsert({ numero: Number(val(f, 'numero')), hotmart_product_id: val(f, 'produto').trim(), ...(f.elements.link?.value.trim() ? { link: f.elements.link.value.trim() } : {}) }, { onConflict: 'numero' })); toast('Temporada ligada.'); }); });
    $('#fa').addEventListener('submit', e => { e.preventDefault(); run(async () => { const f = e.target;
      await q(sb.from('temporada_acessos').upsert({ temporada: Number(val(f, 'numero')), email: val(f, 'email').trim().toLowerCase(), transacao: 'manual-' + val(f, 'email').trim().toLowerCase(), status: 'active' }, { onConflict: 'transacao,temporada' })); toast('Acesso dado.'); }); });
    $('#ff').addEventListener('submit', e => { e.preventDefault(); run(async () => {
      const rows = ['foto_entrada', 'foto_entrada_tel', 'foto_despedida'].map(key => ({ key, value: val(e.target, key) || null }));
      await q(sb.from('journey_settings').upsert(rows, { onConflict: 'key' })); toast('Fotografias guardadas.');
    }); });
    $('#fs').addEventListener('submit', e => { e.preventDefault(); run(async () => {
      const f = e.target, rows = [['series_title', val(f, 'title')], ['series_text', el(f, 'text').value.trim()], ['series_image', val(f, 'image')]].map(([key, value]) => ({ key, value: value || null }));
      await q(sb.from('journey_settings').upsert(rows, { onConflict: 'key' })); toast('Cartão da série guardado.');
    }); });
    $('#nc').addEventListener('click', () => { openModal(`<h2>Novo capítulo</h2><form id="f"><label>Título<input name="title" required></label><label>Resumo (uma ou duas frases)<textarea name="summary" rows="2"></textarea></label><button class="btn" type="submit">Criar capítulo</button><p class="hint">Fica como rascunho até o publicares.</p></form>`);
      $('#f').addEventListener('submit', e => { e.preventDefault(); run(async () => { const f = e.target; const r = await q(sb.from('journey_chapters').insert({ title: val(f, 'title'), summary: val(f, 'summary') || null, sort: nextSort(chs), published: false }).select().single()); closeModal(); toast('Capítulo criado.'); go('serie', r.id); }); }); });
    $$('tr[data-ch]').forEach(tr => tr.addEventListener('click', () => go('serie', tr.dataset.ch)));
  }

  async function viewCapitulo(id) {
    const [ch, mods] = await Promise.all([q(sb.from('journey_chapters').select('*').eq('id', id).single()), q(sb.from('journey_modules').select('*').eq('chapter_id', id).order('sort'))]);
    $('#view').innerHTML = `<p><a href="#" id="back">Voltar aos capítulos</a></p><h2>${esc(ch.title)} ${pubPill(ch.published)}</h2>${previewBar()}
      <div class="panel"><form id="fc"><div class="grid2"><label>Título<input name="title" required value="${esc(ch.title)}"></label><label>Ordem<input name="sort" type="number" value="${esc(ch.sort)}"></label></div>
      <label>Resumo (aparece no cartão do capítulo)<textarea name="summary" rows="2">${esc(ch.summary)}</textarea></label>
      <label>Temporada<input name="season" type="number" min="1" value="${esc(ch.season||1)}"></label>
      <label>Texto do capítulo<textarea name="body" rows="7">${esc(ch.body)}</textarea></label>${imgField('cover_url', 'Fotografia do capítulo', ch.cover_url, 'capitulos')}<label>Link da Hotmart (abre ao tocar na fotografia)<input name="hotmart_url" type="url" placeholder="https://" value="${esc(ch.hotmart_url||'')}"></label><label>Vídeo de prévia (YouTube, Vimeo ou .mp4)<input name="preview_url" type="url" placeholder="https://" value="${esc(ch.preview_url||'')}"></label><div class="grid2"><label>Ligação da roadmap (opcional)<input name="roadmap_url" type="url" placeholder="https://…" value="${esc(ch.roadmap_url||'')}"></label></div>
      <div class="grid2"><label>Materiais (um por linha: Título | https://…)<textarea name="materials" rows="3">${esc(linksToLines(ch.materials))}</textarea></label><label>Ligações (um por linha: Título | https://…)<textarea name="links" rows="3">${esc(linksToLines(ch.links))}</textarea></label></div>
      <label class="chk"><input type="checkbox" name="published" ${ch.published ? 'checked' : ''}> Publicado (visível para os participantes)</label>
      <div class="row"><button class="btn" type="submit">Guardar capítulo</button><button class="btn red" type="button" id="del">Eliminar capítulo</button></div></form></div>
      <h3>Módulos deste capítulo</h3><div class="bar"><button class="btn" id="nm">Novo módulo</button></div>
      ${mods.length ? mods.map(m => `<div class="panel row mod"><div class="row" style="flex:1">${thumb(m.image_url)}<div><b>${esc(m.title)}</b> ${pubPill(m.published)}<br><span class="muted small">${esc((m.body || '').slice(0, 110))}</span></div></div><button class="btn ghost" data-em="${m.id}">Editar</button></div>`).join('') : '<div class="panel"><p class="muted">Este capítulo ainda não tem módulos.</p></div>'}`;
    bindImgFields($('#fc'));
    $('#back').addEventListener('click', e => { e.preventDefault(); go('serie'); });
    $('#fc').addEventListener('submit', e => { e.preventDefault(); run(async () => { const f = e.target;
      await q(sb.from('journey_chapters').update({ title: val(f, 'title'), sort: Number(val(f, 'sort') || 0), summary: val(f, 'summary') || null, season: Number(val(f, 'season') || 1), hotmart_url: val(f, 'hotmart_url') || null, preview_url: val(f, 'preview_url') || null, roadmap_url: val(f, 'roadmap_url') || null, body: el(f, 'body').value.trim() || null, cover_url: val(f, 'cover_url') || null, materials: linesToLinks(el(f, 'materials').value), links: linesToLinks(el(f, 'links').value), published: val(f, 'published') }).eq('id', id));
      toast('Capítulo guardado.'); go('serie', id); }); });
    $('#del').addEventListener('click', () => run(() => confirmDelete('journey_chapters', id, 'este capítulo, os seus módulos e o seu mapa', () => go('serie'))));
    const mform = m => `<form id="f"><label>Título<input name="title" required value="${esc(m.title)}"></label><label>Texto<textarea name="body" rows="6">${esc(m.body)}</textarea></label><label>Ligação do vídeo ou conteúdo audiovisual<input name="video_url" type="url" placeholder="https://…" value="${esc(m.video_url)}"></label>${imgField('image_url', 'Imagem do módulo', m.image_url, 'modulos')}<div class="grid2"><label>Ordem<input name="sort" type="number" value="${m.sort == null ? nextSort(mods) : m.sort}"></label><label class="chk"><input type="checkbox" name="published" ${m.published ? 'checked' : ''}> Publicado</label></div><div class="row"><button class="btn" type="submit">Guardar módulo</button>${m.id ? '<button class="btn red" type="button" id="delm">Eliminar</button>' : ''}</div></form>`;
    const msave = mid => e => { e.preventDefault(); run(async () => { const f = e.target, row = { chapter_id: id, title: val(f, 'title'), body: el(f, 'body').value.trim() || null, video_url: val(f, 'video_url') || null, image_url: val(f, 'image_url') || null, sort: Number(val(f, 'sort') || 0), published: val(f, 'published') };
      await q(mid ? sb.from('journey_modules').update(row).eq('id', mid) : sb.from('journey_modules').insert(row)); closeModal(); toast('Módulo guardado.'); go('serie', id); }); };
    $('#nm').addEventListener('click', () => { openModal('<h2>Novo módulo</h2>' + mform({})); bindImgFields($('#f')); $('#f').addEventListener('submit', msave(null)); });
    $$('[data-em]').forEach(b => b.addEventListener('click', () => { const m = mods.find(x => x.id === b.dataset.em); openModal('<h2>Editar módulo</h2>' + mform(m)); bindImgFields($('#f')); $('#f').addEventListener('submit', msave(m.id)); $('#delm').addEventListener('click', () => run(() => confirmDelete('journey_modules', m.id, 'este módulo', () => { closeModal(); go('serie', id); }))); }));
  }

  /* ---------- Biblioteca Criativa ---------- */
  async function viewBiblioteca() {
    await window.BibliotecaAdmin({ sb, $, $$, esc, q, run, toast, openModal, closeModal, imgField, bindImgFields, cats: CATS, previewBar, thumb });
  }

  /* ---------- Mapa do Criador ---------- */
  async function viewMapa(cap) {
    const [chs, rasc, pub] = await Promise.all([q(sb.from('journey_chapters').select('id,title,published,cover_url').order('season').order('sort')), q(sb.from('journey_map_drafts').select('chapter_id,data')), q(sb.from('journey_map_published').select('chapter_id,data'))]);
    const de = (l, id) => l.find(x => x.chapter_id === id)?.data?.pecas?.length || 0;
    const i = chs.findIndex(c => String(c.id) === String(cap));
    if (i >= 0) {
      $('#view').innerHTML = `<div class="mapa-area"><div class="mapa-topo"><button type="button" class="btn ghost" id="mp-volta">Capítulos</button><b>Capítulo ${i + 1}: ${esc(chs[i].title)}</b></div><iframe title="Quadro do capítulo" src="/mapa/?c=${encodeURIComponent(chs[i].id)}&painel=1" allow="clipboard-write"></iframe></div>`;
      $('#mp-volta').onclick = () => go('mapa');
      return;
    }
    $('#view').innerHTML = `<h2>Mapa do Criador</h2><p class="muted">Toca num capítulo. O quadro abre aqui, dentro do painel.</p><div class="mapas">${chs.map((c, n) => `<button type="button" class="panel" data-cap="${esc(c.id)}">${c.cover_url ? `<img src="${esc(c.cover_url)}" alt="">` : ''}<b>Capítulo ${n + 1}: ${esc(c.title)}</b><span class="muted small">${de(pub, c.id) ? 'Publicado, ' + de(pub, c.id) + ' peças' : de(rasc, c.id) ? 'Rascunho, ' + de(rasc, c.id) + ' peças' : 'Quadro vazio'}</span></button>`).join('') || '<p class="muted">Cria primeiro um capítulo em Capítulos e módulos.</p>'}</div>`;
    $$('#view [data-cap]').forEach(b => b.onclick = () => go('mapa', b.dataset.cap));
  }

  /* ---------- Integrações: eventos Hotmart ---------- */
  const EVT_HELP = { processado: 'Concluído com sucesso.', ignorado: 'Evento sem efeito (tipo não tratado ou já anulado por um reembolso).', produto_sem_ligacao: 'O produto da Hotmart não está ligado. Em «Produtos e ligações», preenche o identificador Hotmart do produto da Jornada.', erro_convite: 'Não foi possível criar a conta do comprador. Concede o acesso à mão em «Clientes e acessos».', dados_incompletos: 'A compra chegou sem e-mail ou sem transacção.', erro: 'Falhou ao processar; a Hotmart volta a tentar.', recebido: 'Recebido, ainda por processar.' };
  const EVT_BAD = ['erro', 'erro_convite', 'produto_sem_ligacao', 'dados_incompletos'];
  async function viewHotmart() {
    const rows = await q(sb.from('webhook_events').select('*').eq('provider', 'hotmart').order('received_at', { ascending: false }).limit(100));
    const bad = rows.filter(r => EVT_BAD.includes(r.status));
    $('#view').innerHTML = `<h2>Eventos Hotmart</h2><p class="muted small">Compras, reembolsos e cancelamentos recebidos da Hotmart (últimos 100). Cada compra aprovada cria o acesso à Jornada e envia o e-mail ao comprador.</p>
      ${bad.length ? `<div class="panel warn"><b>${bad.length} evento(s) precisam de atenção.</b> Vê a coluna «O que fazer».</div>` : '<div class="panel note">Sem eventos com problemas nos últimos 100.</div>'}
      ${rows.length ? `<div class="wrap-x"><table><thead><tr><th>Quando</th><th>Evento</th><th>Estado</th><th>O que fazer</th><th>Detalhe</th></tr></thead><tbody>${rows.map(r => `<tr><td>${dt(r.received_at)}</td><td>${esc(r.event_type)}</td><td><span class="pill ${EVT_BAD.includes(r.status) ? 'cancelado' : 'active'}">${esc(r.status)}</span></td><td class="small">${esc(EVT_HELP[r.status] || '')}</td><td class="small muted">${esc(r.detail || '')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="panel"><p class="muted">Ainda não chegou nenhum evento da Hotmart.</p></div>'}`;
  }


  /* ======================================================================
     v13.1 — Membros e Acessos, Estrutura da Jornada, Diagnóstico, Pedidos
     ====================================================================== */
  const authHeader = async () => { const { data } = await sb.auth.getSession(); return { Authorization: 'Bearer ' + data.session.access_token }; };
  const api = async (path, opts = {}) => {
    const r = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', ...(await authHeader()), ...(opts.headers || {}) } });
    const raw = await r.text(); let j = null; try { j = JSON.parse(raw); } catch (e) { /* resposta que não é JSON */ }
    return { status: r.status, j, raw };
  };
  const GRANT_MSG = {
    sem_sessao: 'A tua sessão terminou. Sai e entra de novo.', sessao_invalida: 'A tua sessão terminou. Sai e entra de novo.',
    sem_permissao: 'Esta sessão não tem permissão de administrador. Se tens a verificação em dois passos activa, sai e entra de novo com o código.',
    migracao_em_falta: 'A base de dados ainda não tem a função de acessos. Abre Sistema > Diagnóstico: ele diz o que correr no Supabase.',
    chave_servico: 'O Supabase recusou a chave secreta configurada no Cloudflare. Abre Sistema > Diagnóstico.',
    config: 'Faltam variáveis no Cloudflare (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY). Abre Sistema > Diagnóstico.',
    resend_config: 'O e-mail não está configurado: falta a variável RESEND_API_KEY no Cloudflare.',
    email_envio: 'O Resend recusou o envio do e-mail (normalmente o domínio do remetente ainda não está verificado).',
    link: 'O Supabase não conseguiu gerar o link de acesso. Confirma, no Supabase, Authentication > URL Configuration.',
    utilizador: 'Não foi possível criar ou localizar a conta.', acesso: 'A conta existe, mas o acesso não foi gravado. Abre Sistema > Diagnóstico.',
    limite: 'Fizeste demasiados pedidos seguidos. Espera alguns minutos.', origem: 'Pedido recusado por segurança. Recarrega a página.',
    email: 'O e-mail não é válido.', encomenda_inexistente: 'Encomenda não encontrada.', pagamento_nao_confirmado: 'Confirma primeiro o pagamento da encomenda.',
    servidor: 'Erro inesperado no servidor.'
  };
  const explainApi = ({ status, j }) => {
    if (!j) return status === 404 || status === 405 ? 'O servidor não encontrou esta função (erro ' + status + '). A pasta "functions" tem de estar publicada no Cloudflare Pages, na raiz do projecto.' : 'O servidor respondeu com erro ' + status + ' sem detalhes. Abre Sistema > Diagnóstico.';
    return (GRANT_MSG[j.error] || 'Não foi possível concluir (' + (j.error || status) + ').') + (j.detail ? ' Detalhe: ' + j.detail : '');
  };
  const callGrant = (email, name, { orderRef, sendEmail = true } = {}) => api('/api/admin/grant-access', { method: 'POST', body: JSON.stringify({ email, name, order_ref: orderRef || undefined, send_email: sendEmail }) });
  const resultBox = (kind, html) => `<div class="panel ${kind}" role="status">${html}</div>`;
  const linkBox = link => `<p class="hint">Este link dá acesso à conta. Envia-o só à própria pessoa (por exemplo, por WhatsApp).</p><div class="row"><input readonly value="${esc(link)}" id="lk" style="flex:1;min-width:240px"><button class="btn" type="button" id="cp">Copiar link</button></div>`;
  const bindCopy = root => { const b = $('#cp', root); if (b) b.addEventListener('click', async () => { const i = $('#lk', root); i.select(); try { await navigator.clipboard.writeText(i.value); toast('Link copiado.'); } catch (e) { document.execCommand('copy'); toast('Link copiado.'); } }); };

  // Usada também pelas encomendas de Angola (com referência de pagamento confirmado).
  async function grant(email, name, orderRef) {
    const r = await callGrant(email, name, { orderRef });
    if (!r.j || !r.j.ok) throw new Error(explainApi(r));
    toast(r.j.invited ? 'Conta criada, acesso concedido e e-mail enviado.' : 'Acesso concedido e e-mail enviado.');
  }

  async function viewAcessos() {
    $('#view').innerHTML = `<h2>Membros e Acessos</h2>
      <details class="dobra"><summary>+ Adicionar pessoa</summary><form id="fg" class="panel"><div class="grid2"><label>Nome<input name="name" autocomplete="off"></label><label>E-mail<input name="email" type="email" required autocomplete="off"></label><label>Telefone (opcional, guarda também nos contactos)<input name="phone" autocomplete="off"></label></div>
      <label class="chk"><input type="checkbox" name="send" checked> Enviar e-mail de acesso</label>
      <button class="btn" type="submit">Adicionar e dar acesso</button>
      <div id="gres"></div></form></details>
      <div class="bar"><input id="s" placeholder="Pesquisar por nome ou e-mail"></div><div id="alist"></div>`;
    let ents = [], pm = {};
    const loadList = async () => {
      const [e, profs] = await Promise.all([q(sb.from('journey_entitlements').select('*').order('created_at', { ascending: false }).limit(500)), q(sb.from('profiles').select('id,display_name,email'))]);
      ents = e; pm = {}; profs.forEach(p => { pm[p.id] = p; }); draw();
    };
    const draw = () => {
      const s = ($('#s').value || '').toLowerCase();
      const list = ents.filter(e => { const p = pm[e.user_id] || {}; return !s || ((p.display_name || '') + ' ' + (p.email || '')).toLowerCase().includes(s); });
      $('#alist').innerHTML = `<div class="wrap-x"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Origem</th><th>Estado</th><th>Desde</th><th></th></tr></thead><tbody>${list.map(e => { const p = pm[e.user_id] || {}; return `<tr><td><button type="button" class="link-ficha" data-ficha="${esc(p.email || '')}" data-nome="${esc(p.display_name || '')}">${esc(p.display_name || p.email || '—')}</button></td><td>${esc(p.email || '—')}</td><td><select data-src="${e.id}" aria-label="Origem">${opts([['hotmart', 'Hotmart'], ['angola_order', 'Compra em Angola'], ['manual', 'Manual']], e.source)}</select></td><td>${pill(ENT_ST, e.status)}</td><td>${dt(e.created_at)}</td><td>${e.status === 'active' ? `<button class="btn ghost" data-sus="${e.id}">Suspender</button> <button class="btn red" data-rev="${e.id}">Revogar</button>` : `<button class="btn ghost" data-act="${e.id}">Reactivar</button>`}</td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">Ainda sem pessoas com acesso.</td></tr>'}</tbody></table></div>`;
      const setStatus = (attr, status, ask, done) => $$(`[${attr}]`).forEach(b => b.addEventListener('click', () => run(async () => { if (!confirm(ask)) return; await q(sb.from('journey_entitlements').update({ status }).eq('id', b.getAttribute(attr))); toast(done); await loadList(); })));
      $$('#alist [data-ficha]').forEach(b => b.onclick = () => run(async () => {
        const mail = b.dataset.ficha.toLowerCase(); if (!mail) return toast('Este acesso não tem e-mail.', true);
        const achado = (await q(sb.from('contacts').select('id').ilike('email', mail.replace(/[\\%_]/g, '\\$&')).limit(1)))[0];
        achado ? openContact(achado.id) : openContactForm({ name: b.dataset.nome, email: mail, status: 'pago' });
      }));
      $$('[data-src]').forEach(sel => sel.addEventListener('change', () => run(async () => { await q(sb.from('journey_entitlements').update({ source: sel.value }).eq('id', sel.getAttribute('data-src'))); toast('Origem actualizada.'); await loadList(); })));
      setStatus('data-sus', 'suspended', 'Suspender este acesso? É reversível.', 'Acesso suspenso.');
      setStatus('data-rev', 'revoked', 'Revogar este acesso?', 'Acesso revogado.');
      setStatus('data-act', 'active', 'Reactivar este acesso?', 'Acesso reactivado.');
      if (!$('#alist').dataset.bm) { $('#alist').dataset.bm = 1; barraMassa($('#alist'), () => $$('#alist tbody tr'), d => { const b = d.querySelector('[data-src]'); return b && (ents.find(x => String(x.id) === b.dataset.src) || {}).user_id; }, 'membro', async ids => ids.map(i => { const p = pm[i] || {}; return { nome: p.display_name || p.email, email: p.email }; })); }
    };
    $('#s').addEventListener('input', draw);
    $('#fg').addEventListener('submit', e => { e.preventDefault(); run(async () => {
      const f = e.target, email = val(f, 'email').toLowerCase(), name = val(f, 'name'), phone = val(f, 'phone'), send = val(f, 'send'), res = $('#gres'), btn = $('button[type=submit]', f);
      btn.disabled = true; res.innerHTML = '<p class="muted">A processar…</p>';
      try {
        const r = await callGrant(email, name, { sendEmail: send });
        if (r.j && r.j.ok) {
          if (phone) { try { const norm = phone.replace(/\D/g, ''); const ex = norm ? await q(sb.from('contacts').select('id').eq('phone_norm', norm).limit(1)) : []; if (norm && !ex.length) await q(sb.from('contacts').insert({ name: name || null, phone: '+' + norm, phone_norm: norm, email, origin: 'painel', status: 'pago' })); } catch (er) { toast('Acesso concedido, mas o contacto não foi guardado: ' + friendly(er), true); } }
          res.innerHTML = resultBox('ok', `<b>${r.j.invited ? 'Conta criada e acesso concedido.' : 'Acesso concedido a uma conta que já existia.'}</b> ${r.j.email_sent ? 'O e-mail foi enviado a ' + esc(email) + '.' : 'Nenhum e-mail foi enviado.'}${r.j.action_link ? linkBox(r.j.action_link) : ''}`);
          bindCopy(res); f.reset(); f.send.checked = true; await loadList();
        } else {
          const emailProblem = r.j && (r.j.error === 'email_envio' || r.j.error === 'resend_config');
          res.innerHTML = resultBox('warn', `<b>Não foi concluído. Nada foi activado.</b> ${esc(explainApi(r))}${emailProblem ? `<p class="hint">Se precisas de dar acesso já, podes conceder sem enviar e-mail: o painel mostra-te um link seguro para enviares tu à pessoa.</p><button class="btn ghost" type="button" id="noemail">Conceder acesso sem enviar e-mail</button>` : ''}`);
          const ne = $('#noemail'); if (ne) ne.addEventListener('click', () => run(async () => { const r2 = await callGrant(email, name, { sendEmail: false }); if (r2.j && r2.j.ok) { res.innerHTML = resultBox('ok', `<b>Acesso concedido.</b> Nenhum e-mail foi enviado.${linkBox(r2.j.action_link)}`); bindCopy(res); await loadList(); } else res.innerHTML = resultBox('warn', esc(explainApi(r2))); }));
        }
      } finally { btn.disabled = false; }
    }); });
    await loadList();
  }

  /* ---------- Como a Jornada está organizada ---------- */
  async function viewEstrutura() {
    const [chs, mods, lib, ents, sett] = await Promise.all([q(sb.from('journey_chapters').select('*').order('sort')), q(sb.from('journey_modules').select('id,chapter_id,title,published,sort').order('sort')), q(sb.from('library_items').select('id,category,published')), q(sb.from('journey_entitlements').select('id,status')), soft(sb.from('journey_settings').select('*'))]);
    const S = {}; (sett || []).forEach(r => { S[r.key] = r.value; });
    const pubN = a => a.filter(x => x.published).length;
    const todo = [];
    if (!pubN(chs)) todo.push('Nenhum capítulo está publicado: o participante vê a área vazia. Abre A Série, entra no capítulo e marca Publicado.');
    if (!S.series_image) todo.push('O cartão da série ainda não tem imagem de pré-visualização.');
    if (!pubN(lib)) todo.push('A Biblioteca Criativa não tem nenhuma referência publicada.');
    if (!ents.some(e => e.status === 'active')) todo.push('Ainda ninguém tem acesso activo. Adiciona pessoas em Membros e Acessos.');
    $('#view').innerHTML = `<h2>Capítulos</h2>
      ${todo.length ? `<div class="panel warn"><b>Falta para a área ficar completa:</b><ul>${todo.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
      <div class="tree"><div class="node"><h3>1. A Série </h3><p class="muted small">${esc(S.series_title || 'A Série')} ${S.series_image ? ' · com imagem' : ' · sem imagem'}</p><button class="btn ghost" data-go="serie">Editar a série</button></div>
      ${chs.length ? chs.map((c, i) => `<div class="node"><h3>Capítulo ${i + 1}: ${esc(c.title)} ${pubPill(c.published)}</h3>${mods.filter(m => m.chapter_id === c.id).map(m => `<p class="sub">${esc(m.title)} ${pubPill(m.published)}</p>`).join('') || '<p class="sub muted">Sem módulos.</p>'}<button class="btn ghost" data-go="serie" data-arg="${c.id}">Editar capítulo</button></div>`).join('') : '<div class="node"><p class="muted">Ainda não há capítulos.</p></div>'}</div>`;
    $$('#view .node').forEach(n => { const b = n.querySelector('[data-go]'); if (!b) return; n.classList.add('cap'); n.querySelectorAll('p').forEach(p => p.remove()); b.textContent = '›'; b.setAttribute('aria-label', 'Editar'); n.addEventListener('click', e => { if (e.target !== b) b.click(); }); });
    $$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go, b.dataset.arg)));
  }

  /* ---------- Diagnóstico ---------- */

  // Gestão de todos os cupões, dentro de Membros especiais.
  async function desenharCupoes(caixa) {
    const [rows, config] = await Promise.all([q(sb.from('cupoes').select('*').order('slot')), soft(sb.from('mestre_config').select('*'))]);
    const entrada = config && config[0] ? config[0].codigo || '' : '';
    caixa.innerHTML = '<form class="panel" id="f-entrada"><h3 style="margin-top:0">Cupão de entrada dos Mestres</h3><p class="muted small">Quem comprar a Jornada na Hotmart com este código, e tiver o pagamento confirmado, entra sozinho em Mestres da Jornada e em Membros especiais. O painel não envia nada. Deixa vazio para desligar.</p><label>Código criado na Hotmart<input name="codigo" maxlength="60" autocomplete="off" value="' + esc(entrada) + '"></label><button class="btn">Guardar</button></form>'
      + '<p class="muted small">Cupões para enviar: cria o cupão na Hotmart, cola aqui o mesmo código e o link de pagamento, e activa.</p>'
      + rows.map(c => `<form class="panel" data-slot="${esc(c.slot)}"><h3 style="margin-top:0">${esc(c.nome)}: ${c.percentagem}%</h3><div class="grid2"><label>Desconto %<input name="pct" type="number" min="1" max="100" value="${c.percentagem}"></label><label>Código na Hotmart<input name="codigo" value="${esc(c.codigo || '')}"></label><label>Link de pagamento<input name="link" type="url" value="${esc(c.link || '')}"></label><label>Válido até<input name="ate" type="date" value="${esc(c.ate || '')}"></label><label><input name="activo" type="checkbox" ${c.activo ? 'checked' : ''}> Activo</label></div><button class="btn" type="submit">Guardar cupão</button></form>`).join('');
    $('#f-entrada', caixa).onsubmit = e => { e.preventDefault(); run(async () => {
      const codigo = val(e.target, 'codigo').toUpperCase() || null;
      await q(sb.from('mestre_config').upsert({ id: true, codigo, actualizado: new Date().toISOString() }));
      toast(codigo ? 'Cupão dos Mestres guardado.' : 'Entrada automática desligada.'); }); };
    $$('form[data-slot]', caixa).forEach(f => f.addEventListener('submit', e => { e.preventDefault(); run(async () => {
      const d = { percentagem: +val(f, 'pct'), codigo: val(f, 'codigo') || null, link: val(f, 'link') || null, ate: val(f, 'ate') || null, activo: val(f, 'activo') };
      if (d.activo && !(d.codigo && d.link)) return toast('Falta o código ou o link.', true);
      await q(sb.from('cupoes').update(d).eq('slot', f.dataset.slot)); toast('Cupão guardado.');
    }); }));
  }

  const PAGINAS_SITE = [['', 'Início'], ['design', 'Design'], ['direccao-criativa', 'Direcção criativa'], ['jornada-do-criador', 'Jornada do Criador'], ['sobre', 'Sobre']];
  const PAGINAS_LIVRO = [['literatura', 'Literatura'], ['literatura/judas-tem-depressao', 'Judas Tem Depressão']];
  async function viewConteudo(pagina = '', paginas = PAGINAS_SITE) {
    const doc = new DOMParser().parseFromString(await (await fetch('../' + (pagina ? pagina + '/' : '') + 'index.html', { cache: 'no-store' })).text(), 'text/html');
    const rows = await q(sb.from('site_conteudo').select('*').eq('pagina', pagina));
    const itens = [...new Map([...doc.querySelectorAll('img[src]')].map(i => ['img', i.getAttribute('src')]).concat([...doc.querySelectorAll('h1,h2,h3,p')].filter(t => !t.children.length && t.textContent.trim()).map(t => ['texto', t.textContent.trim()])).map(x => [x.join('|'), x])).values()];
    $('#view').innerHTML = '<h2>Imagens e textos</h2><p class="muted small">Escolhe a página. A imagem grava assim que a escolhes. Recuar volta à versão anterior.</p><label>Página<select id="pg">' + paginas.map(([v, n]) => `<option value="${v}" ${v === pagina ? 'selected' : ''}>${n}</option>`).join('') + '</select></label>' + itens.map(([tipo, o], n) => { const r = rows.find(x => x.tipo === tipo && x.original === o); const atual = r ? r.novo : o; return `<form class="panel" data-n="${n}" style="width:100%">${tipo === 'img' ? `<img src="${esc(/^https?:/.test(atual) ? atual : '../' + atual.replace(/^(\.\.\/|\/)+/, ''))}" alt="" style="width:100%;max-height:320px;object-fit:contain"><label>Trocar imagem<input type="file" name="f" accept="image/jpeg,image/png,image/webp"></label>` : `<label>Texto<textarea name="t" rows="3" required>${esc(atual)}</textarea></label><button class="btn" type="submit">Guardar</button> `}${r ? '<button class="btn" type="button" data-recuar>Recuar</button>' : ''}</form>`; }).join('');
    $('#pg').addEventListener('change', e => run(() => viewConteudo(e.target.value, paginas)));
    document.querySelectorAll('form[data-n]').forEach(f => { const [tipo, original] = itens[f.dataset.n]; const r = rows.find(x => x.tipo === tipo && x.original === original);
      const gravar = async novo => { await q(sb.from('site_conteudo').upsert({ pagina, tipo, original, novo, anterior: r ? r.novo : null })); toast('Guardado.'); await viewConteudo(pagina, paginas); };
      f.onsubmit = e => { e.preventDefault(); if (tipo === 'texto') run(() => gravar(val(f, 't'))); };
      f.querySelector('[type=file]')?.addEventListener('change', e => run(async () => { const file = e.target.files[0], path = 'site/' + Date.now() + '.' + file.type.split('/')[1]; const { error } = await sb.storage.from('site-media').upload(path, file); if (error) throw error; await gravar(sb.storage.from('site-media').getPublicUrl(path).data.publicUrl); }));
      f.querySelector('[data-recuar]')?.addEventListener('click', () => run(async () => { const k = { pagina, tipo, original }; if (r.anterior) await q(sb.from('site_conteudo').update({ novo: r.anterior, anterior: null }).match(k)); else await q(sb.from('site_conteudo').delete().match(k)); await viewConteudo(pagina, paginas); }));
    });
  }

  const crmF = { origem: '', estado: '', area: '', busca: '' };
  async function viewCrm(aba = 'leads') {
    $('#view').innerHTML = `<h2>CRM por origem</h2><div class="bar"><button type="button" class="btn${aba === 'leads' ? '' : ' ghost'}" data-aba="leads">Leads por origem</button><button type="button" class="btn${aba === 'membros' ? '' : ' ghost'}" data-aba="membros">Partilhas e Crias</button></div><div id="crm-corpo"><p class="muted">A carregar…</p></div>`;
    $$('[data-aba]').forEach(b => b.onclick = () => run(() => viewCrm(b.dataset.aba)));
    if (aba === 'membros') return viewMembros();
    const rows = await soLeads(await q(sb.from('contacts').select('*').order('created_at', { ascending: false }).limit(1000)));
    const origem = c => c.origin || 'sem origem';
    $('#crm-corpo').innerHTML = `<div class="bar"><input id="crm-q" type="search" placeholder="Pesquisar" value="${esc(crmF.busca)}"><select id="crm-a">${opts(['Jornada', 'Livro', 'Design', 'Direcção criativa', 'Outros'].map(x => [x, x]), crmF.area, 'Todos os produtos e serviços')}</select><select id="crm-o">${opts([...new Set(rows.map(origem))].map(x => [x, x]), crmF.origem, 'Todas as origens')}</select><select id="crm-e">${opts(CONTACT_ST, crmF.estado, 'Todos os estados')}</select></div><div id="crm-ind" class="cards"></div><div id="crm-lista"></div>`;
    const desenhar = () => {
      const t = semAcentos(crmF.busca);
      const f = rows.filter(c => (!crmF.area || areaDe(c) === crmF.area) && (!crmF.origem || origem(c) === crmF.origem) && (!crmF.estado || c.status === crmF.estado) && (!t || semAcentos([c.name, c.email, c.phone, (c.tags || []).join(' ')].join(' ')).includes(t)));
      const ganhos = f.filter(c => ['pago', 'em_preparacao', 'concluido'].includes(c.status)).length;
      $('#crm-ind').innerHTML = `<div class="card"><b>${f.length}</b><span>Leads</span></div><div class="card"><b>${f.filter(c => ['interessado', 'em_processo_de_compra', 'a_aguardar_pagamento'].includes(c.status)).length}</b><span>Oportunidades</span></div><div class="card"><b>${f.length ? Math.round(ganhos / f.length * 100) : 0}%</b><span>Conversão (${ganhos})</span></div>`;
      const g = {}; f.forEach(c => (g[origem(c)] ||= []).push(c));
      $('#crm-lista').innerHTML = Object.entries(g).map(([o, l]) => `<details class="panel" open><summary><b>${esc(o)}</b> (${l.length})</summary>${l.map(c => `<form data-c="${c.id}" style="border-top:1px solid #8884;padding-top:8px"><button type="button" class="btn ghost" data-abrir="${esc(c.id)}">${esc(c.name || c.email || c.phone || 'Sem nome')}</button><p class="muted small">Segmento: ${esc([].concat(c.tags || []).join(', ') || 'por definir')} · Estado: ${esc(label(CONTACT_ST, c.status))} · desde ${dt(c.created_at)}</p><label>Comportamento<textarea name="c" rows="2">${esc(c.comportamento || '')}</textarea></label><button class="btn">Guardar</button> <button type="button" class="btn ghost" data-ficha="${c.id}">Histórico e responder</button></form>`).join('')}</details>`).join('') || '<p class="muted">Sem leads com estes filtros.</p>';
      $$('[data-abrir]').forEach(b => b.onclick = () => run(() => openContact(b.dataset.abrir)));
      $$('form[data-c]').forEach(x => x.onsubmit = e => { e.preventDefault(); run(async () => { const v = val(x, 'c'); await q(sb.from('contacts').update({ comportamento: v }).eq('id', x.dataset.c)); rows.find(r => String(r.id) === x.dataset.c).comportamento = v; toast('Guardado.'); }); });
      $$('[data-fu]').forEach(b => b.onclick = () => marcar(l.find(c => String(c.id) === b.dataset.fu)));
    $$('[data-ficha]').forEach(x => x.onclick = () => run(() => openContact(x.dataset.ficha)));
    };
    $('#crm-q').oninput = e => { crmF.busca = e.target.value; desenhar(); };
    [['#crm-a', 'area'], ['#crm-o', 'origem'], ['#crm-e', 'estado']].forEach(([id, k]) => $(id).onchange = e => { crmF[k] = e.target.value; desenhar(); });
    desenhar();
  }

  // Lista com selecção individual ou total, usada por Mestres e Membros especiais.
  function grupoDePessoas(pessoas, linha, depois) {
    $('#view').insertAdjacentHTML('beforeend', `<div class="bar"><input id="gp-q" type="search" placeholder="Filtrar por e-mail"></div><div id="gp-l">${pessoas.map(m => `<div class="panel" data-email="${esc(semAcentos(m.email))}" data-u="${esc(m.user_id)}">${esc(m.email)} ${linha(m)}</div>`).join('') || '<p class="muted">Ninguém nesta lista.</p>'}</div>`);
    $('#gp-q').oninput = e => { $$('#gp-l [data-email]').forEach(d => { d.hidden = !d.dataset.email.includes(semAcentos(e.target.value)); }); };
    barraMassa($('#gp-l'), () => $$('#gp-l [data-u]'), d => d.dataset.u, 'membro', async ids => pessoas.filter(m => ids.includes(String(m.user_id))).map(m => ({ nome: m.email, email: m.email })), { extra: [['Mensagem na área de membros', async ids => comGrupo(() => window.XiriGrupo.abrir(sb, () => run(depois), ids))]] });
  }

  // Datas em grupos, do mais recente para o mais antigo.
  function porData(lista, data, linha) {
    const hoje = new Date().setHours(0, 0, 0, 0);
    const grupo = d => d >= hoje ? 'Hoje' : d >= hoje - 6 * 864e5 ? 'Últimos 7 dias' : d >= hoje - 29 * 864e5 ? 'Últimos 30 dias' : new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(d);
    const g = new Map();
    [...lista].sort((a, b) => new Date(data(b)) - new Date(data(a))).forEach(x => { const k = grupo(+new Date(data(x))); if (!g.has(k)) g.set(k, []); g.get(k).push(x); });
    return [...g].map(([k, l]) => `<section data-g><h3>${esc(k)} (${l.length})</h3>${l.map(linha).join('')}</section>`).join('');
  }

  // Lista de Leads: cartão clicável e duas acções.
  function listaPessoas(titulo, l, fu) {
    const sel = new Set();
    $('#view').innerHTML = `<h2>${titulo}</h2><p class="muted small">${l.length} contacto(s)</p><div class="bar"><input type="search" id="lp-q" placeholder="Procurar"><select id="lp-st">${opts(CONTACT_ST, '', 'Todos os estados')}</select></div><label class="chk"><input type="checkbox" id="lp-all"> Seleccionar todos</label><div class="bar" id="lp-g" hidden><button type="button" class="btn">Enviar aos seleccionados</button></div><div id="lp">${l.map(c => `<div class="panel click" data-id="${esc(c.id)}" data-st="${esc(c.status)}" data-t="${esc([c.name, c.email, c.phone].join(' ').toLowerCase())}"><label class="chk"><input type="checkbox" aria-label="Seleccionar"></label><b style="font-size:1.15rem">${esc(c.name || c.email || c.phone || 'Sem nome')}</b><p class="muted small">${esc([c.name && c.email, c.phone, dt(c.created_at), c.origin, label(CONTACT_ST, c.status)].filter(Boolean).join(' · '))}</p><button type="button" class="btn" data-ir="com">Enviar mensagem</button> <button type="button" class="btn ghost" data-ir="fu">${fu}</button></div>`).join('') || '<p class="muted">Ainda sem contactos.</p>'}</div>`;
    $$('#lp [data-id]').forEach(d => { d.onclick = e => { if (!e.target.closest('label')) run(() => openContact(d.dataset.id, e.target.dataset.ir)); }; $('input', d).onchange = e => { e.target.checked ? sel.add(d.dataset.id) : sel.delete(d.dataset.id); $('#lp-g').hidden = !sel.size; }; });
    $('#lp-all').onchange = e => $$('#lp [data-id]').filter(d => !d.hidden).forEach(d => { const c = $('input', d); c.checked = e.target.checked; c.onchange({ target: c }); });
    $('#lp-g button').onclick = () => run(() => compor([...sel]));
    const filtrar = () => $$('#lp [data-id]').forEach(d => { d.hidden = !d.dataset.t.includes($('#lp-q').value.toLowerCase()) || !!($('#lp-st').value && d.dataset.st !== $('#lp-st').value); });
    $('#lp-q').oninput = filtrar; $('#lp-st').onchange = filtrar;
  }
  const todosContactos = () => q(sb.from('contacts').select('*').order('created_at', { ascending: false }).limit(5000));
  // Leads são quem ainda não comprou nem é membro. Sem o SQL novo, mostra todos.
  async function soLeads(rows) {
    const c = (await soft(sb.rpc('admin_clientes'))) || [], ids = new Set(c.map(x => x.contact_id)), mails = new Set(c.map(x => x.email).filter(Boolean));
    return rows.filter(r => !ids.has(r.id) && !mails.has((r.email || '').toLowerCase()));
  }
  // Alertas do dia e da semana: foco, prospecção, valores por receber e clientes mais activos.
  async function viewAlertas(per = 'hoje') {
    const [cs, sv, cl] = await Promise.all([todosContactos(), soft(sb.from('contacto_servicos').select('*')), soft(sb.rpc('admin_clientes'))]);
    const ini = new Date(); ini.setHours(0, 0, 0, 0);
    const agenda = await soft(sb.from('agendamentos').select('*').gte('inicio', ini.toISOString()).lt('inicio', new Date(+ini + ({ semana: 7, mes: 31, ano: 365 }[per] || 1) * 864e5).toISOString()).neq('estado', 'cancelado').order('inicio').limit(30));
    const pend = await soft(sb.from('orders').select('contact_id,ref,amount_kz,contacts(name),products(name)').eq('payment_status', 'pendente').neq('status', 'cancelado').limit(200));
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const desde = per === 'semana' ? new Date(hoje - 6 * 864e5) : per === 'mes' ? new Date(hoje.getFullYear(), hoje.getMonth(), 1) : per === 'ano' ? new Date(hoje.getFullYear(), 0, 1) : hoje;
    const semana = per !== 'hoje';
    const dias = c => Math.floor((Date.now() - new Date(c.last_contact_at || c.created_at)) / 864e5), max = semana ? 15 : 5, nome = c => c.name || c.email || c.phone || 'Sem nome';
    const bloco = (titulo, linhas) => `<div class="panel"><h3 style="margin-top:0">${titulo} (${linhas.length})</h3>${linhas.slice(0, max).map(([id, t]) => `<p><button type="button" class="btn ghost" data-al="${esc(id || '')}">${esc(t)}</button></p>`).join('') || '<p class="muted">Nada pendente.</p>'}</div>`;
    const foco = cs.filter(c => /interess|processo|aguarda/.test(c.status) && dias(c) >= (semana ? 0 : 2)).sort((a, b) => dias(b) - dias(a));
    const novos = cs.filter(c => new Date(c.created_at) >= desde);
    const receber = (sv || []).filter(s => s.estado !== 'cancelado' && Number(s.pago) < Number(s.valor));
    const activos = (cl || []).filter(x => x.compras > 0).sort((a, b) => b.compras - a.compras);
    const falta = id => cs.find(c => c.id === id) || {};
    const grupos = [
      ['Retomar', foco.map(c => [c.id, nome(c), `há ${dias(c)} dias`])],
      ['Confirmar', (pend || []).map(o => [o.contact_id, o.contacts?.name || 'Sem nome', `${o.products?.name || 'encomenda'} · ${o.ref || ''}`])],
      ['Novos', novos.map(c => [c.id, nome(c), c.origin || ''])],
      ['Receber', receber.map(x => [x.contact_id, nome(falta(x.contact_id)), `${x.valor - x.pago} ${x.moeda} · ${x.nome}`])],
      ['Clientes', activos.map(x => [x.contact_id, x.nome || x.email, `${x.compras} compra(s)`])]
    ];
    $('#view').innerHTML = `<div class="hj-topo"><h2>Hoje</h2><div class="bar chips">${[['hoje', 'Hoje'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(([k, t]) => `<button type="button" class="btn${k === per ? '' : ' ghost'}" data-per="${k}" aria-pressed="${k === per}">${t}</button>`).join('')}</div></div><div class="hj-cartoes">${grupos.map(([t, l], i) => `<button type="button" data-g="${i}"><b>${l.length}</b>${t}</button>`).join('')}</div><div id="hj-lista"></div><div id="hj-extra"></div><div class="panel"><h3 style="margin-top:0">Agenda</h3>${(agenda || []).map(x => `<p><b>${esc(dt(x.inicio))}</b> · ${esc(x.nome || x.assunto || 'Compromisso')}</p>`).join('') || '<p class="muted">Nada marcado.</p>'}</div>`;
    const mostrar = i => {
      $$('.hj-cartoes button').forEach(b => b.classList.toggle('on', +b.dataset.g === i));
      $('#hj-lista').innerHTML = grupos[i][1].slice(0, max).map(([id, n, d]) => { const tel = window.XiriNumero(falta(id).phone); return `<div class="hj-linha"><button type="button" data-al="${esc(id || '')}"><b>${esc(n)}</b><small>${esc(d)}</small></button>${tel ? `<a href="https://wa.me/${tel}" target="_blank" rel="noopener" aria-label="WhatsApp de ${esc(n)}"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg></a>` : ''}</div>`; }).join('') || '<p class="muted">Nada pendente.</p>';
      $$('#hj-lista [data-al]').forEach(b => b.onclick = () => b.dataset.al && run(() => openContact(b.dataset.al)));
    };
    $$('.hj-cartoes button').forEach(b => b.onclick = () => mostrar(+b.dataset.g));
    $$('[data-per]').forEach(b => b.onclick = () => run(() => viewAlertas(b.dataset.per)));
    mostrar(Math.max(0, grupos.findIndex(g => g[1].length)));
    await window.Hoje?.({ sb, $, $$, esc, q, run, toast, openModal, closeModal, go }, per);
  }
  async function viewClientes() {
    const c = await soft(sb.rpc('admin_clientes'));
    if (!c) return void ($('#view').innerHTML = '<h2>Clientes</h2><div class="panel warn">Falta correr database/fase-9-clientes.sql no Supabase.</div>');
    const comprou = c.filter(x => x.compras > 0);
    $('#view').innerHTML = `<h2>Clientes</h2><p class="muted small">${comprou.length} cliente(s) com compra registada. ${c.length - comprou.length} membro(s) sem compra registada.</p><div class="bar"><input type="search" id="cl-q" placeholder="Procurar nome, e-mail ou produto"></div><div class="panel wrap-x"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Origem</th><th>Compras</th><th>Produtos</th></tr></thead><tbody id="cl-l"></tbody></table></div>`;
    const ver = () => { const t = $('#cl-q').value.toLowerCase();
      $('#cl-l').innerHTML = c.filter(x => `${x.nome} ${x.email} ${x.produtos}`.toLowerCase().includes(t)).map(x => `<tr class="click" data-c="${esc(x.contact_id || '')}"><td>${esc(x.nome || '')}</td><td>${esc(x.email || '')}</td><td>${esc(x.origem || '')}</td><td>${esc(x.compras)}</td><td>${esc(x.produtos || '')}</td></tr>`).join('');
      $$('#cl-l tr').forEach(tr => tr.onclick = () => tr.dataset.c && openContact(tr.dataset.c)); };
    $('#cl-q').oninput = ver; ver();
  }
  async function viewLeads() { listaPessoas('Leads', await soLeads(await todosContactos()), 'Agendar follow-up'); }
  // Lista limpa de Mestres e Membros especiais: o registo abre a ficha; as acções de grupo só aparecem ao seleccionar.
  function listaMembros(caixa, pessoas, vazio) {
    const sel = new Set(), ordem = [...pessoas].sort((a, b) => new Date(b.desde) - new Date(a.desde));
    caixa.innerHTML = `<div class="bar"><input type="search" id="lm-q" placeholder="Procurar nome, e-mail ou telefone"><label class="chk"><input type="checkbox" id="lm-all"> Seleccionar todos</label></div>
      <div class="bar" id="lm-g" hidden><b id="lm-n"></b><button type="button" class="btn" data-a="msg">Enviar mensagem</button><button type="button" class="btn ghost" data-a="fu">Agendar follow-up</button><button type="button" class="btn ghost" data-a="area">Mensagem na área de membros</button></div>
      <div id="lm">${ordem.map(p => `<div class="panel click membro" data-id="${esc(p.c.id)}" data-t="${esc(semAcentos([p.c.name, p.c.email, p.c.phone].join(' ')))}" tabindex="0" role="button"><label class="chk"><input type="checkbox" aria-label="Seleccionar ${esc(p.c.name || p.c.email || '')}"></label><div><b>${esc(p.c.name || p.c.email || p.c.phone || 'Sem nome')}</b><p class="muted small">${esc([p.c.name && p.c.email, p.c.phone, 'Desde ' + dt(p.desde), ...p.notas].filter(Boolean).join(' · '))}</p>${window.XiriNumero(p.c.phone) ? '<button type="button" class="btn btn-wa mini" data-zap>WhatsApp</button>' : ''}</div></div>`).join('') || `<p class="muted">${vazio}</p>`}</div>`;
    const contar = () => { $('#lm-g').hidden = !sel.size; $('#lm-n').textContent = sel.size + ' seleccionado(s)'; };
    $$('#lm [data-id]').forEach(d => {
      const abre = alvo => run(() => openContact(d.dataset.id, alvo));
      d.onclick = e => { if (!e.target.closest('label')) abre(e.target.closest('[data-zap]') ? 'com' : undefined); };
      d.onkeydown = e => { if (e.key === 'Enter' && e.target === d) abre(); };
      $('input', d).onchange = e => { e.target.checked ? sel.add(d.dataset.id) : sel.delete(d.dataset.id); contar(); };
    });
    $('#lm-all').onchange = e => $$('#lm [data-id]').filter(d => !d.hidden).forEach(d => { const c = $('input', d); c.checked = e.target.checked; c.onchange({ target: c }); });
    $('#lm-q').oninput = e => { const t = semAcentos(e.target.value); $$('#lm [data-id]').forEach(d => { d.hidden = !d.dataset.t.includes(t); }); };
    $$('#lm-g [data-a]').forEach(b => b.onclick = () => run(async () => {
      const ids = [...sel];
      if (b.dataset.a === 'msg') return compor(ids);
      if (b.dataset.a === 'fu') return marcarVarios(await pessoasContacto(ids));
      const u = pessoas.filter(p => sel.has(String(p.c.id)) && p.user_id).map(p => p.user_id);
      if (!u.length) return toast('Essas pessoas ainda não têm conta na área de membros.', true);
      comGrupo(() => window.XiriGrupo.abrir(sb, () => run(async () => go(tab)), u));
    }));
  }
  // Liga contas a fichas pelo e-mail.
  async function contasEFichas() {
    const [membros, contactos] = await Promise.all([q(sb.rpc('admin_membros')), todosContactos()]);
    const porMail = new Map(); [...contactos].reverse().forEach(c => { if (!c.email) return; const k = c.email.toLowerCase(); if (!porMail.has(k)) porMail.set(k, c); });
    return { membros, contactos, porMail };
  }

  async function viewMestres() {
    const [{ membros, contactos, porMail }, crias, config] = await Promise.all([contasEFichas(), q(sb.from('crias').select('*')), soft(sb.from('mestre_config').select('*'))]);
    const conta = new Map(membros.map(m => [m.user_id, m]));
    const pessoas = crias.map(k => {
      const m = conta.get(k.user_id), c = m && porMail.get(String(m.email || '').toLowerCase());
      return c && { c, user_id: k.user_id, desde: k.desde, notas: [k.origem === 'cupao' ? 'Entrou pelo cupão' : 'Atribuição manual'] };
    }).filter(Boolean);
    const vistos = new Set(pessoas.map(p => p.c.id));
    contactos.filter(c => (c.tags || []).includes('mestre') && !vistos.has(c.id)).forEach(c => pessoas.push({ c, desde: c.created_at, notas: ['Por confirmar (sem estatuto na conta)'] }));
    const codigo = config && config[0] && config[0].codigo;
    $('#view').innerHTML = `<h2>Mestres da Jornada</h2><p class="muted small">${pessoas.length} pessoa(s). Compraram a Jornada com o cupão dos Mestres ou foram atribuídas à mão.</p>
      ${config === null ? '<div class="panel warn">Falta correr database/v69.sql no Supabase: a entrada automática ainda não funciona.</div>' : `<p class="small">Entrada automática: <b>${codigo ? 'ligada, cupão ' + esc(codigo) : 'desligada (sem cupão definido)'}</b> · <button type="button" class="link-apagar" id="cfg-cupao">Alterar</button></p>`}
      <details class="panel"><summary>Adicionar Mestre</summary><form id="add"><p class="muted small">Para quem já tem conta e comprou sem o cupão. Não envia nada.</p><label>E-mail da conta<input name="email" type="email" required></label><button class="btn">Adicionar</button></form></details>
      <div class="panel"><b>Mensagens para Membros especiais</b><p class="muted small">Ao abrir a ficha de um membro especial, aparecem primeiro, marcados como Especial. Usa {nome} para o primeiro nome.</p><button type="button" class="btn" id="msg-esp">Criar e editar mensagens</button></div>
      <div id="lm-caixa"></div>`;
    $('#msg-esp').onclick = () => run(() => viewPlaybook(/^WhatsApp · Membros especiais$/, 'dos Membros especiais', CAT_ESP));
    listaMembros($('#lm-caixa'), pessoas, 'Ainda não há Mestres.');
    if ($('#cfg-cupao')) $('#cfg-cupao').onclick = () => go('cupoes');
    $('#add').onsubmit = e => { e.preventDefault(); run(async () => { await q(sb.rpc('admin_add_cria', { p_email: val(e.target, 'email') })); toast('Adicionado.'); await viewMestres(); }); };
  }

  // Conversas de WhatsApp: uma linha por número, resposta dentro do painel.
  async function viewWhatsApp(numero) {
    const msgs = await q(sb.from('comunicacoes').select('*').eq('canal', 'whatsapp').order('criado', { ascending: false }).limit(500));
    const nWa = s => { const d = String(s || '').replace(/\D/g, '').replace(/^00/, ''); return d.length === 9 && d[0] === '9' ? '244' + d : d; };
    const cs = await q(sb.from('contacts').select('id,name,phone').not('phone', 'is', null).limit(1000));
    const de = new Map(cs.map(c => [nWa(c.phone), c]));
    const conv = new Map(); msgs.forEach(m => { if (!conv.has(m.destino)) conv.set(m.destino, []); conv.get(m.destino).push(m); });
    const nome = n => de.get(n)?.name || '+' + n;
    if (!numero) {
      $('#view').innerHTML = `<h2>WhatsApp</h2><p><button class="btn ghost" id="wa-rec">Actualizar</button></p>${conv.size ? [...conv].map(([n, l]) => `<div class="panel"><p><strong>${esc(nome(n))}</strong> ${l[0].direcao === 'entrada' ? '<span class="muted small">· Por responder</span>' : ''}<br><span class="muted small">${dt(l[0].criado)} · ${esc((l[0].texto || l[0].modelo || l[0].anexo_nome || '').slice(0, 80))}</span></p><button class="btn" data-wa="${esc(n)}">Abrir</button></div>`).join('') : '<p class="muted">Ainda não há mensagens.</p>'}`;
      $('#wa-rec').onclick = () => run(() => viewWhatsApp());
      $$('[data-wa]').forEach(b => b.onclick = () => run(() => viewWhatsApp(b.dataset.wa)));
      return;
    }
    const l = [...(conv.get(numero) || [])].reverse(), c = de.get(numero);
    $('#view').innerHTML = `<p><button class="btn ghost" id="wa-volta">Voltar</button> <button class="btn ghost" id="wa-rec">Actualizar</button></p><h2>${esc(nome(numero))}</h2>
      <div class="tl">${l.map(m => `<p><small>${m.direcao === 'entrada' ? 'Recebida' : 'Enviada'} · ${dt(m.criado)} · ${esc(m.estado)}</small><br>${esc(m.texto || m.modelo || m.anexo_nome || '').replace(/\n/g, '<br>')}${m.erro ? `<br><small>${esc(m.erro)}</small>` : ''}</p>`).join('')}</div>
      ${c ? '<form class="panel" id="wa-f"><label>Resposta<textarea name="texto" rows="3" required maxlength="4000"></textarea></label><button class="btn">Enviar</button> <span id="wa-estado" role="status"></span></form>' : '<p class="muted">Este número não está nos contactos. Cria o contacto com este telefone para responder.</p>'}`;
    $('#wa-volta').onclick = () => run(() => viewWhatsApp());
    $('#wa-rec').onclick = () => run(() => viewWhatsApp(numero));
    if (!c) return;
    let chave = crypto.randomUUID();
    $('#wa-f').onsubmit = e => { e.preventDefault(); run(async () => {
      const b = $('button', e.target), estado = $('#wa-estado'); b.disabled = true; estado.textContent = 'A enviar…';
      const f = new FormData(); Object.entries({ canal: 'whatsapp', tipo: 'contacto', id: c.id, chave, texto: val(e.target, 'texto') }).forEach(([k, v]) => f.append(k, v));
      const { ok, j } = await chamar('/api/canais/enviar', f); b.disabled = false;
      if (!ok || j.estado !== 'enviado') { estado.textContent = 'Não enviada. ' + (j.erro || ''); return; }
      await viewWhatsApp(numero); }); };
  }

  // Um CRM por produto sobre a mesma tabela de contactos: a mesma pessoa pode estar em vários, sem duplicar.
  const tabela = (cab, linhas) => linhas.length ? `<div class="wrap-x"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="muted">Ainda sem registos.</p>';
  async function viewJornada() {
    const [ac, leads, enc] = await Promise.all([soft(sb.from('journey_entitlements').select('status').limit(1000)), soft(sb.from('contacts').select('origin,tags').limit(1000)), soft(sb.from('orders').select('status,payment_status,products!inner(kind)').eq('products.kind', 'journey').limit(1000))]);
    const n = (l, f) => l ? l.filter(f).length : '—';
    const cartoes = [['acessos', 'Alunos activos', n(ac, a => a.status === 'active')], ['acessos', 'Acessos suspensos ou revogados', n(ac, a => a.status !== 'active')], ['crm-jornada', 'Leads', n(leads, c => /jornada|hotmart|s[eé]rie/i.test((c.tags || []).join(' ') + ' ' + (c.origin || '')))], ['enc-jornada', 'Compras em Angola por pagar', n(enc, o => ['pendente', 'referencia_enviada'].includes(o.payment_status) && o.status !== 'cancelado')]];
    $('#view').innerHTML = `<h2>A Jornada do Criador</h2><div class="grid2">${cartoes.map(([t, l, v]) => `<button type="button" class="panel" data-ir="${t}" style="text-align:left;cursor:pointer;color:inherit;font:inherit"><span class="muted small">${l}</span><br><b style="font-size:2rem">${v}</b></button>`).join('')}</div>`;
    $$('#view [data-ir]').forEach(b => b.onclick = () => go(b.dataset.ir));
    await window.Crescimento.jornada(sb, $('#view'));
  }
  async function viewConvites() {
    const [cv, ind, cp, pf] = await Promise.all([soft(sb.from('convites').select('*').order('criado', { ascending: false }).limit(500)), soft(sb.from('indicacoes').select('*').order('criada', { ascending: false }).limit(500)), soft(sb.from('cupoes_pessoais').select('*').order('expira', { ascending: false }).limit(500)), soft(sb.from('profiles').select('id,email'))]);
    const quem = id => ((pf || []).find(p => p.id === id) || {}).email || '—';
    const falhou = [cv, ind, cp].includes(null) ? '<div class="panel warn">Parte dos dados não pôde ser lida. Vê o Diagnóstico.</div>' : '';
    const rev = await soft(sb.from('pedidos_codigo').select('*').order('criado', { ascending: false }).limit(100));
    $('#view').innerHTML = `<h2>Convites da Jornada</h2>${falhou}<div class="panel"><h3 style="margin-top:0">Activar o Gavião</h3><form id="gv"><label>E-mail de quem convidou<input name="membro" type="email" required></label><label>E-mail de quem comprou pelo convite<input name="amigo" type="email" required></label><button class="btn">Activar</button></form></div><div class="panel"><h3 style="margin-top:0">Pedidos de revisão</h3>${rev === null ? '<p>Corre o SQL fase-36.</p>' : rev.map(p => `<p><b>${esc(quem(p.user_id))}</b> · código de ${esc(quem(p.referrer))} · partilhado a ${esc(p.data_partilha)} · ${esc(p.estado)}<br><button type="button" class="btn ghost" data-prova="${esc(p.comprovativo)}">Ver comprovativo</button>${p.estado === 'pendente' ? ` <button type="button" class="btn" data-rev="${esc(p.id)}" data-ok="1">Aprovar</button> <button type="button" class="btn ghost" data-rev="${esc(p.id)}">Rejeitar</button>` : ''}</p>`).join('') || '<p class="muted">Sem pedidos.</p>'}</div><h3>Códigos de convite</h3>${tabela(['E-mail', 'Código', 'Criado'], (cv || []).map(c => [c.email, c.codigo, dt(c.criado)]))}<h3>Compras feitas por convite</h3>${tabela(['Quem convidou', 'Quem comprou', 'Válida', 'Data'], (ind || []).map(i => [quem(i.referrer), i.email, i.valida ? 'Sim' : 'Não', dt(i.criada)]))}<h3>Cupões pessoais</h3>${tabela(['Pessoa', 'Código', 'Desconto', 'Expira', 'Usado'], (cp || []).map(c => [quem(c.user_id), c.codigo, c.percentagem + '%', dt(c.expira), c.usado ? 'Sim' : 'Não']))}`;
    window.Estatuto?.($('#view'), { sb, toast });
    $('#gv').onsubmit = e => { e.preventDefault(); run(async () => { const m = e.target.membro.value.trim().toLowerCase(), p = (pf || []).find(x => String(x.email || '').toLowerCase() === m); if (!p) return toast('Não há conta com esse e-mail.', true); await q(sb.rpc('indicacao_angola', { p_membro: p.id, p_email: e.target.amigo.value.trim() })); toast('Gavião activado.'); viewConvites(); }); };
    $$('#view [data-prova]').forEach(b => b.onclick = () => run(async () => { const w = open('', '_blank'); const u = await q(sb.storage.from('comprovativos').createSignedUrl(b.dataset.prova, 120)); if (w) w.location = u.signedUrl; }));
    $$('#view [data-rev]').forEach(b => b.onclick = () => run(async () => { const sim = !!b.dataset.ok, nota = prompt(sim ? 'Nota para o membro (opcional):' : 'Motivo da rejeição:'); if (nota === null) return; const r = await q(sb.rpc('decidir_codigo', { p_id: b.dataset.rev, p_aprovar: sim, p_nota: nota })); if (r !== 'ok') return toast('Não foi possível: a compra já está atribuída ou o pedido já foi decidido.', true); toast('Decisão guardada.'); viewConvites(); }));
  }

  async function viewCrmProduto(nome, regra) {
    const l = (await q(sb.from('contacts').select('id,name,email,phone,origin,status,tags,created_at').order('created_at', { ascending: false }).limit(1000)))
      .filter(c => regra.test((c.tags || []).join(' ') + ' ' + (c.origin || '')));
    const leads = await soLeads(l); l.length = 0; l.push(...leads);
    $('#view').innerHTML = `<h2>CRM · ${esc(nome)}</h2><p class="muted small">${l.length} contacto(s)</p>
      <div class="bar"><input type="search" id="cp-q" placeholder="Procurar nome, e-mail ou telefone"></div><div class="panel" id="cp-l">
      ${porData(l, c => c.created_at, c => `<div class="row" data-t="${esc([c.name, c.email, c.phone].join(' ').toLowerCase())}"><button type="button" class="btn ghost" data-ficha="${esc(c.id)}">${esc(c.name || c.email || c.phone || 'Sem nome')}</button> <span class="muted small">${esc(c.email || '')} ${esc(c.phone || '')}</span></div>`) || '<p class="muted">Ainda não há contactos deste produto.</p>'}</div>`;
    $('#cp-q').oninput = e => { $$('#view [data-t]').forEach(d => { d.hidden = !d.dataset.t.includes(e.target.value.toLowerCase()); }); };
    $$('[data-ficha]').forEach(b => b.onclick = () => run(() => openContact(b.dataset.ficha)));
    barraMassa($('#cp-l'), () => $$('#cp-l [data-t]'), d => d.querySelector('[data-ficha]')?.dataset.ficha);
  }

  const ORIGEM_ESPECIAL = { manual: 'Adicionado à mão', mestre: '', 'mestre-cupao': 'Entrou pelo cupão', indicacao: 'Trouxe compras por indicação', 'lista-natal': 'Veio da lista de Natal' };
  async function viewEspeciais(abrirCupoes) {
    const [linhas, { membros }] = await Promise.all([q(sb.from('membros_especiais').select('*,contacts(*)').order('desde', { ascending: false }).limit(5000)), contasEFichas()]);
    const conta = new Map(membros.filter(m => m.email).map(m => [m.email.toLowerCase(), m]));
    const pessoas = linhas.filter(x => x.contacts).map(x => { const m = conta.get(String(x.contacts.email || '').toLowerCase());
      return { c: x.contacts, desde: x.desde, user_id: m && m.user_id, notas: [m && m.cria ? 'Mestre da Jornada' : '', ORIGEM_ESPECIAL[x.origem], x.natal_enviado_em ? 'Natal enviado' : x.natal_falha ? 'Natal falhou' : '', m && Number(m.compras) ? m.compras + ' compra(s) indicada(s)' : ''] }; });
    $('#view').innerHTML = `<h2>Membros especiais</h2><p class="muted small">${pessoas.length} pessoa(s), das mais recentes para as mais antigas.</p>
      <form class="panel" id="novo-p"><h3 style="margin-top:0">Adicionar pessoa</h3><div class="grid2"><label>Nome<input name="name"></label><label>E-mail<input name="email" type="email"></label><label>Telefone (WhatsApp)<input name="phone" inputmode="tel"></label></div><button class="btn">Adicionar</button></form>
      <div class="bar" id="natal" hidden><button type="button" class="btn" id="natal-enviar"></button><span class="muted small" id="natal-info" role="status"></span></div>
      <div id="lm-caixa"></div>`;
    listaMembros($('#lm-caixa'), pessoas, 'Ainda sem pessoas. Adiciona acima.');
    // Cupão de Natal: vai para os Membros especiais, sem lista à parte. Precisa do v70.sql.
    if (linhas.length && 'natal_enviado_em' in linhas[0]) {
      const comMail = linhas.filter(x => x.contacts?.email), porEnviar = comMail.filter(x => !x.natal_enviado_em && !x.natal_falha).length, falhados = comMail.filter(x => !x.natal_enviado_em && x.natal_falha).length;
      const b = $('#natal-enviar'), info = $('#natal-info'), semMail = linhas.length - comMail.length;
      $('#natal').hidden = false; b.textContent = `Enviar cupão de Natal (${porEnviar + falhados} por enviar)`; b.disabled = !(porEnviar + falhados);
      info.textContent = semMail ? `${semMail} sem e-mail: envia por «Enviar mensagem» e «Juntar cupão».` : '';
      b.onclick = () => run(async () => {
        if (!confirm(`Enviar o cupão de Natal por e-mail a ${porEnviar + falhados} membro(s) especial(is)?`)) return;
        b.disabled = true; let total = 0, repetir = falhados > 0, problema = '';
        for (;;) {
          info.textContent = `A enviar… ${total} enviado(s).`;
          const r = await chamar('/api/enviar-natal', { repetirFalhas: repetir }); repetir = false;
          if (!r.ok) { problema = r.j.erro || 'erro'; break; }
          total += r.j.enviados;
          if (r.j.falhas.length) { problema = `${r.j.falhas[0].email}: ${r.j.falhas[0].motivo}`; break; }
          if (!r.j.restantes || !r.j.enviados) break;
        }
        await viewEspeciais();
        toast(problema ? `${total} enviado(s). Parou: ${problema}` : `${total} enviado(s).`, !!problema);
      });
    }
    $('#novo-p').onsubmit = e => { e.preventDefault(); run(async () => {
      const f = e.target, email = val(f, 'email').toLowerCase(), phone = val(f, 'phone'), name = val(f, 'name');
      if (!email && !phone) return toast('Indica o e-mail ou o telefone.', true);
      // Procura primeiro a ficha que já existe, para não duplicar a pessoa.
      let ja = email ? (await q(sb.from('contacts').select('id').ilike('email', email.replace(/[\\%_]/g, '\\$&')).order('created_at').limit(1)))[0] : null;
      if (!ja && digits(phone)) ja = (await q(sb.from('contacts').select('id').eq('phone_norm', digits(phone)).limit(1)))[0];
      const novo = !ja;
      if (novo) ja = await q(sb.from('contacts').insert({ name: name || null, email: email || null, phone: phone || null, phone_norm: digits(phone) || null, origin: 'manual', status: 'novo_lead', tags: ['jornada', 'especial'] }).select('id').single());
      await q(sb.from('membros_especiais').upsert({ contact_id: ja.id }, { onConflict: 'contact_id', ignoreDuplicates: true }));
      toast(novo ? 'Adicionado.' : 'Já tinha ficha: está nos Membros especiais, sem duplicar.'); await viewEspeciais(); }); };
  }

  async function viewMembros() {
    const [l, espera, visitas] = await Promise.all([q(sb.rpc('admin_membros')), q(sb.from('espera_cria').select('*').order('criado')), q(sb.from('visitas').select('*').not('email', 'is', null).order('quando', { ascending: false }).limit(200))]);
    const de = id => esc((l.find(x => x.user_id === id) || {}).email || id), porEmail = {}; visitas.forEach(x => (porEmail[x.email] ||= []).push(x.pagina));
    $('#crm-corpo').innerHTML = '<p class="muted small">Por ordem de inscrição: os primeiros aparecem em cima.</p><div class="wrap-x"><table><thead><tr><th>Membro</th><th>Inscrito</th><th>Partilha</th><th>Compras</th><th>Mestre da Jornada</th></tr></thead><tbody>' + l.map(m => `<tr><td>${esc(m.email)}</td><td>${dt(m.inscrito)}</td><td>${m.codigo ? 'Tem ligação' : '—'}</td><td>${m.compras} <button class="btn" data-ao="${m.user_id}">+ Angola</button> <button class="btn" data-gasto="${m.user_id}">Desconto usado</button></td><td><button class="btn" data-u="${m.user_id}" data-on="${m.cria ? 1 : ''}">${m.cria ? 'Retirar' : 'Nomear'}</button></td></tr>`).join('') + '</tbody></table></div><div class="panel"><h3>Lista de espera do Começo do Cria</h3>' + espera.map(x => `<p>${de(x.user_id)} · ${dt(x.criado)}</p>`).join('') + '</div><div class="panel"><h3>Comportamento no site</h3>' + Object.entries(porEmail).map(([k, p]) => `<p><b>${esc(k)}</b>: ${esc([...new Set(p)].join(', '))}</p>`).join('') + '</div>';
    document.querySelectorAll('[data-ao]').forEach(b => b.onclick = () => run(async () => { const email = prompt('E-mail da pessoa que comprou em Angola (pagamento já confirmado):'); if (!email || !email.includes('@')) return; await q(sb.rpc('indicacao_angola', { p_membro: b.dataset.ao, p_email: email })); toast('Registado.'); await viewCrm('membros'); }));
    document.querySelectorAll('[data-gasto]').forEach(b => b.onclick = () => run(async () => { if (!confirm('Marcar o desconto acumulado (até 50%) como usado?')) return; await q(sb.rpc('admin_usar_desconto', { p_user: b.dataset.gasto })); toast('Desconto gasto.'); }));
    document.querySelectorAll('[data-u]').forEach(b => b.onclick = () => run(async () => { await q(b.dataset.on ? sb.from('crias').delete().eq('user_id', b.dataset.u) : sb.from('crias').insert({ user_id: b.dataset.u })); await viewCrm('membros'); }));
  }

  /* ---------- Envios por e-mail e WhatsApp ---------- */
  const EST_COM = [['pendente', 'Pendente'], ['em_processamento', 'Em processamento'], ['enviado', 'Enviado'], ['entregue', 'Entregue'], ['falhou', 'Falhou'], ['cancelado', 'Cancelado'], ['recebido', 'Recebida'], ['repetido', 'Já enviado']];
  function dobra(titulo, filhos) { const d = document.createElement('details'), r = document.createElement('summary'); d.className = 'dobra'; r.textContent = titulo; d.append(r, ...filhos); return d; }
  async function viewEnvios(pre) {
    $('#view').innerHTML = '<h2>Envios e campanhas</h2><p class="muted">A carregar…</p>';
    const [contactos, membros] = await Promise.all([q(sb.from('contacts').select('id,name,email,phone,origin,status,tags').order('created_at', { ascending: false }).limit(1000)), soft(sb.rpc('admin_membros'))]);
    const especiais = new Set(((await soft(sb.from('membros_especiais').select('contacts(email)'))) || []).map(x => String(x.contacts?.email || '').toLowerCase()).filter(Boolean));
    let fonte = (pre && pre.fonte) || 'contacto';
    const escolhidos = new Set((pre && pre.ids) || []);
    const pessoas = () => fonte === 'contacto'
      ? contactos.map(c => ({ id: c.id, nome: c.name || c.email || c.phone, email: c.email, tel: c.phone, c }))
      : (membros || []).map(m => ({ id: m.user_id, nome: m.email, email: m.email, tel: '', c: m }));
    $('#view').innerHTML = `<h2>Envios e campanhas</h2>
      <div class="panel"><h3 style="margin-top:0">Para quem</h3><div class="bar"><select id="ev-fonte">${opts([['contacto', 'Contactos e leads'], ['membro', 'Membros (só e-mail)']], fonte)}</select><input id="ev-q" type="search" placeholder="Pesquisar"><select id="ev-cat"></select><select id="ev-est">${opts(CONTACT_ST, '', 'Todos os estados')}</select><select id="ev-ori">${opts([...new Set(contactos.map(c => c.origin).filter(Boolean))].map(x => [x, x]), '', 'Todas as origens')}</select></div>
      <label><input type="checkbox" id="ev-todos" style="width:auto"> Seleccionar todos os visíveis</label><div id="ev-lista" style="max-height:260px;overflow:auto"></div><p id="ev-resumo" role="status"></p></div>
      <form class="panel" id="ev-form"><h3 style="margin-top:0">Mensagem</h3><div class="row"><label><input type="checkbox" name="c_email" checked style="width:auto"> E-mail</label><label><input type="checkbox" name="c_whatsapp" style="width:auto"> WhatsApp</label></div>
      <label>Assunto (e-mail)<input name="assunto" maxlength="150"></label><label>Mensagem<textarea name="texto" rows="5" maxlength="4000"></textarea></label>
      <div class="grid2"><label>Modelo aprovado do WhatsApp (fora das 24 horas)<input name="modelo" placeholder="nome_do_modelo"></label><label>Língua do modelo<input name="lingua" value="pt_PT"></label></div>
      <label>Anexo<input type="file" name="ficheiro" accept="image/jpeg,image/png,video/mp4,video/3gpp,audio/aac,audio/mp4,audio/mpeg,audio/amr,audio/ogg,application/pdf"></label><div id="ev-previa"></div>
      <button class="btn" type="submit">Rever e enviar</button></form>
      <div id="ev-rever"></div><div id="ev-res"></div><div class="panel"><h3 style="margin-top:0">Histórico</h3><div id="ev-hist"></div></div>`;
    const f = $('#ev-form');
    const barra = $('#ev-fonte').parentNode, filtros = dobra('Filtros', [...barra.querySelectorAll('select')].filter(x => x.id !== 'ev-fonte')); barra.after(filtros);
    const api = el(f, 'modelo').closest('.grid2'); const m1 = document.createComment(''); api.before(m1); m1.replaceWith(dobra('WhatsApp fora das 24 horas', [api]));
    const hist = $('#ev-hist').parentNode; hist.querySelector('h3').remove(); const m2 = document.createComment(''); hist.before(m2); m2.replaceWith(dobra('Histórico', [hist]));
    if (pre && pre.canal) { el(f, 'c_email').checked = pre.canal === 'email'; el(f, 'c_whatsapp').checked = pre.canal === 'whatsapp'; }
    const categorias = () => { $('#ev-cat').innerHTML = fonte === 'contacto' ? opts(['Jornada', 'Livro', 'Design', 'Direcção criativa', 'Outros'].map(x => [x, x]), '', 'Todos os produtos e serviços') : opts([['mestres', 'Mestres'], ['especiais', 'Membros especiais']], '', 'Todos os membros'); $('#ev-est').hidden = $('#ev-ori').hidden = fonte !== 'contacto'; };
    const visiveis = () => { const t = semAcentos($('#ev-q').value), cat = $('#ev-cat').value, e = $('#ev-est').value, o = $('#ev-ori').value;
      return pessoas().filter(x => (!t || semAcentos([x.nome, x.email, x.tel].join(' ')).includes(t)) && (fonte === 'contacto' ? (!cat || areaDe(x.c) === cat) && (!e || x.c.status === e) && (!o || x.c.origin === o) : !cat || (cat === 'mestres' ? x.c.cria : especiais.has(String(x.email || '').toLowerCase())))); };
    const resumo = () => { const s = pessoas().filter(x => escolhidos.has(x.id)); $('#ev-resumo').textContent = s.length ? `${s.length} seleccionado(s): ${s.slice(0, 15).map(x => x.nome).join(', ')}${s.length > 15 ? '…' : ''}` : 'Ninguém seleccionado.'; $('#ev-rever').textContent = ''; };
    const lista = () => { $('#ev-lista').innerHTML = visiveis().map(x => `<label class="row"><input type="checkbox" value="${esc(x.id)}"${escolhidos.has(x.id) ? ' checked' : ''} style="width:auto"> ${esc(x.nome)} <span class="muted small">${esc(x.email || 'sem e-mail')}${fonte === 'contacto' ? ' · ' + esc(x.tel || 'sem telefone') : ''}</span></label>`).join('') || '<p class="muted">Ninguém com estes filtros.</p>'; resumo(); };
    $('#ev-lista').onchange = e => { e.target.checked ? escolhidos.add(e.target.value) : escolhidos.delete(e.target.value); $('#ev-todos').checked = false; resumo(); };
    $('#ev-todos').onchange = e => { visiveis().forEach(x => e.target.checked ? escolhidos.add(x.id) : escolhidos.delete(x.id)); lista(); };
    ['#ev-q', '#ev-cat', '#ev-est', '#ev-ori'].forEach(i => $(i).oninput = () => { $('#ev-todos').checked = false; lista(); });
    $('#ev-fonte').onchange = e => { fonte = e.target.value; escolhidos.clear(); categorias(); canais(); lista(); };
    const canais = () => { const w = el(f, 'c_whatsapp'); w.disabled = fonte !== 'contacto'; if (w.disabled) w.checked = false; };
    f.oninput = () => { $('#ev-rever').textContent = ''; };
    el(f, 'ficheiro').onchange = e => { const x = e.target.files[0], v = $('#ev-previa'); v.textContent = ''; if (!x) return; const t = x.type.split('/')[0];
      const n = document.createElement(t === 'image' ? 'img' : t === 'video' || t === 'audio' ? t : 'p'); if (n.tagName === 'P') n.textContent = x.name; else { n.src = URL.createObjectURL(x); n.controls = true; n.style.cssText = 'max-width:100%;max-height:240px'; } v.append(n); };
    f.onsubmit = e => { e.preventDefault();
      const dest = pessoas().filter(x => escolhidos.has(x.id)), cs = ['email', 'whatsapp'].filter(c => el(f, 'c_' + c).checked), fic = el(f, 'ficheiro').files[0];
      const dados = { texto: val(f, 'texto'), assunto: val(f, 'assunto'), modelo: val(f, 'modelo'), lingua: val(f, 'lingua'), fic };
      if (!dest.length) return toast('Selecciona os destinatários.', true);
      if (!cs.length) return toast('Escolhe pelo menos um canal.', true);
      if (!dados.texto && !fic && !dados.modelo) return toast('Escreve a mensagem ou junta um ficheiro.', true);
      $('#ev-rever').innerHTML = `<div class="panel warn"><b>Confirma o envio</b><p>${dest.length} destinatário(s) por ${cs.map(c => c === 'email' ? 'e-mail' : 'WhatsApp').join(' e ')}${fic ? ' · anexo: ' + esc(fic.name) : ''}${dados.modelo ? ' · modelo: ' + esc(dados.modelo) : ''}</p><p style="white-space:pre-wrap">${esc(dados.texto)}</p><p class="muted small">${dest.map(x => esc(x.nome)).join(', ')}</p>${dest.length > 20 ? `<label>Escreve ${dest.length} para confirmar<input id="ev-n" inputmode="numeric"></label>` : ''}<button type="button" class="btn" id="ev-ok">Confirmar envio</button></div>`;
      const chave = crypto.randomUUID(), tipo = fonte;
      $('#ev-ok').onclick = ev => { if ($('#ev-n') && $('#ev-n').value.trim() !== String(dest.length)) return toast('O número não confere.', true); ev.target.disabled = true; run(() => disparar(dest.flatMap(d => cs.map(canal => ({ d, canal }))), dados, chave, tipo, dest.length > 1)); };
    };
    async function disparar(tarefas, dados, chave, tipo, campanha) {
      const res = [], media = {};
      const mostrar = () => { const caixa = $('#ev-res'); if (!caixa) return; caixa.innerHTML = `<div class="panel"><b>${res.length} de ${tarefas.length}</b>${['email', 'whatsapp'].map(c => { const l = res.filter(r => r.canal === c); return l.length ? `<p>${c === 'email' ? 'E-mail' : 'WhatsApp'}: ${l.filter(r => r.estado === 'enviado').length} enviado(s), ${l.filter(r => r.estado === 'falhou').length} falhado(s)</p>` : ''; }).join('')}${res.map(r => `<p class="small">${esc(r.d.nome)} · ${r.canal === 'email' ? 'E-mail' : 'WhatsApp'} · ${pill(EST_COM, r.estado)} ${esc(r.erro || '')}</p>`).join('')}${res.length === tarefas.length && res.some(r => r.estado === 'falhou') ? '<button type="button" class="btn" id="ev-repetir">Repetir só os que falharam</button>' : ''}</div>`;
        const b = $('#ev-repetir'); if (b) b.onclick = () => { b.disabled = true; run(() => disparar(res.filter(r => r.estado === 'falhou').map(r => ({ d: r.d, canal: r.canal })), dados, chave, tipo, campanha)); }; };
      for (const t of tarefas) {
        const fd = new FormData();
        Object.entries({ canal: t.canal, tipo, id: t.d.id, chave, texto: dados.texto, assunto: dados.assunto, campanha: campanha ? '1' : '' }).forEach(([k, v]) => fd.append(k, v));
        if (t.canal === 'whatsapp') { fd.append('modelo', dados.modelo); fd.append('lingua', dados.lingua); }
        // O ficheiro só sobe uma vez para o WhatsApp; depois reutiliza-se o identificador.
        if (t.canal === 'whatsapp' && media.id) { fd.append('media_id', media.id); fd.append('media_tipo', media.tipo); fd.append('anexo_nome', dados.fic.name); }
        else if (dados.fic) fd.append('ficheiro', dados.fic);
        const { ok, j } = await chamar('/api/canais/enviar', fd);
        if (j.media_id) { media.id = j.media_id; media.tipo = j.media_tipo; }
        res.push({ d: t.d, canal: t.canal, estado: ok ? j.estado : 'falhou', erro: j.erro }); mostrar();
      }
      await historico();
    }
    async function historico() {
      const r = await sb.from('comunicacoes').select('*').order('criado', { ascending: false }).limit(150);
      const h = $('#ev-hist'); if (!h) return;
      h.innerHTML = r.error ? `<div class="panel warn">Histórico indisponível. Corre database/v51-canais.sql no Supabase. (${esc(r.error.message)})</div>` : (r.data || []).map(x => `<p>${pill(EST_COM, x.estado)} <b>${esc(x.destino)}</b> <span class="muted small">${x.canal === 'email' ? 'E-mail' : 'WhatsApp'} · ${dt(x.criado)}${x.anexo_nome ? ' · ' + esc(x.anexo_nome) : ''}${x.lido_em ? ' · lida' : ''}</span><br>${esc(String(x.texto || x.modelo || '').slice(0, 200))}${x.erro ? '<br><span class="muted small">' + esc(x.erro) + '</span>' : ''}</p>`).join('') || '<p class="muted">Ainda não há envios.</p>';
    }
    categorias(); canais(); lista();
    run(() => playbookNa(el(f, 'texto'), ''));
    await historico();
  }

  // Um só formulário para marcar qualquer coisa, a partir de qualquer ecrã do painel. Hora de Luanda.
  let ag;
  const agenda = () => ag || (ag = window.Agenda({ sb, $, $$, esc, openModal, toast, run, chamar, remarcarGoogle: e => marcar({}, e) }));
  function marcar(c = {}, evento) {
    if (!evento) return agenda().form({ nome: c.nome, email: c.email, tel: c.tel || c.phone });
    const amanha = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    openModal(`<h2>${evento ? 'Remarcar' : 'Agendar'}</h2><form id="mk">
      ${evento ? `<p>${esc(evento.titulo)}</p>` : `<label>Tipo<select name="tipo">${['Follow-up', 'Chamada', 'Reunião', 'Tarefa'].map(t => `<option>${t}</option>`).join('')}</select></label><label>Com quem ou o quê<input name="nome" required maxlength="150" value="${esc(c.name || '')}"></label><label>E-mail (recebe o convite)<input name="email" type="email" value="${esc(c.email || '')}"></label><label>Telefone<input name="tel" value="${esc(c.phone || '')}"></label>`}
      <div class="grid2"><label>Data<input name="dia" type="date" required value="${amanha}"></label><label>Hora<input name="hora" type="time" required value="10:00"></label></div>
      <label>Duração (minutos)<input name="minutos" type="number" min="5" max="1440" value="${evento ? Math.round((new Date(evento.fim) - new Date(evento.inicio)) / 60000) || 30 : 30}"></label>
      ${evento ? '' : '<label>Notas<textarea name="notas" rows="3"></textarea></label>'}
      <button class="btn" type="submit">Confirmar</button> <span id="mk-estado" role="status"></span></form>`);
    const f = $('#mk');
    f.onsubmit = e => { e.preventDefault(); run(async () => {
      const b = $('button[type=submit]', f), estado = $('#mk-estado'); b.disabled = true; estado.textContent = 'A marcar…';
      const inicio = new Date(`${val(f, 'dia')}T${val(f, 'hora')}:00+01:00`).toISOString();
      const corpo = evento ? { id: evento.id, inicio, minutos: val(f, 'minutos') } : { titulo: `${val(f, 'tipo')}: ${val(f, 'nome')}`, inicio, minutos: val(f, 'minutos'), email: val(f, 'email'), descricao: [val(f, 'tel') && 'Telefone: ' + val(f, 'tel'), val(f, 'notas')].filter(Boolean).join('\n') };
      let r = await chamar('/api/canais/agenda', corpo);
      if (!r.ok && r.j.conflito && confirm(r.j.erro + '. Marcar na mesma?')) r = await chamar('/api/canais/agenda', { ...corpo, forcar: true });
      b.disabled = false;
      if (!r.ok) { estado.textContent = 'Não marcado. ' + (r.j.erro || ''); return; }
      if (c.id) await q(sb.from('interactions').insert({ contact_id: c.id, channel: 'nota', direction: 'nota', body: `${corpo.titulo} marcado para ${val(f, 'dia')} às ${val(f, 'hora')}` }));
      $('#modal').hidden = true; toast(evento ? 'Remarcado.' : 'Marcado no Google Agenda.'); if (evento) await viewAgenda(); }); };
  }

  // Agenda um compromisso por pessoa, em horas seguidas; salta as horas ocupadas.
  function marcarVarios(pessoas) {
    if (!pessoas.length) return toast('Selecciona pelo menos uma pessoa.', true);
    const amanha = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    openModal(`<h2>Agendar ${pessoas.length} pessoa(s)</h2><form id="mv"><label>Assunto<input name="tipo" required value="Follow-up"></label><div class="grid2"><label>Data<input name="dia" type="date" required value="${amanha}"></label><label>Primeira hora<input name="hora" type="time" required value="10:00"></label></div><label>Minutos por pessoa<input name="minutos" type="number" min="5" max="240" value="30"></label><label class="chk"><input type="checkbox" name="convidar"> Enviar convite por e-mail</label><button class="btn" type="submit">Agendar todos</button> <p id="mv-e" role="status"></p></form>`);
    const f = $('#mv');
    f.onsubmit = e => { e.preventDefault(); run(async () => {
      $('button[type=submit]', f).disabled = true;
      const min = Number(val(f, 'minutos')) || 30, convidar = el(f, 'convidar').checked, falhas = [];
      let t = +new Date(`${val(f, 'dia')}T${val(f, 'hora')}:00+01:00`), feitos = 0;
      for (const p of pessoas) {
        try {
          const aviso = await agenda().gravar({ nome: p.nome, contacto: p.email || p.tel || '', assunto: val(f, 'tipo'), inicio: new Date(t).toISOString(), fim: new Date(t + min * 60000).toISOString(), estado: 'pendente' }, null, convidar ? p.email : ' ');
          feitos++; if (aviso) falhas.push(`${p.nome}: ${aviso}`);
        } catch (e) { falhas.push(`${p.nome}: ${e.message}`); }
        t += min * 60000;
        $('#mv-e').textContent = `${feitos} de ${pessoas.length} marcados. ${falhas.join(' · ')}`;
      }
    }); };
  }
  // Compositor único: ficha (um contacto) e listas (vários). E-mail pelo Resend, WhatsApp pela API da Meta.
  async function compor(ids, canal, caixa, op = {}) {
    let gente = ids.length ? await q(sb.from('contacts').select('id,name,email,phone,consent_marketing').in('id', ids)) : [];
    if (!caixa) { openModal('<h2>Enviar mensagem</h2><div id="cm"></div>'); caixa = $('#cm'); }
    const chat = !!caixa && caixa.id === 'cm-ficha', inicial = chat ? '' : 'Olá, {nome}.\n\n';
    setTimeout(() => caixa.querySelectorAll('[data-anexo]').forEach(b => b.onclick = () => {
      const i = caixa.querySelector('[name=ficheiro]'); i.accept = b.dataset.anexo;
      i.onchange = () => { caixa.querySelector('[data-escolhido]').textContent = i.files[0] ? 'Anexo: ' + i.files[0].name + '. Envia com "Enviar pelo painel".' : ''; const d = caixa.querySelector('.comp-mais'); d.open = true; d.querySelector('.fx-mais').open = true; };
      i.click();
    }));
    caixa.innerHTML = `<form class="panel comp">
      <details data-d><summary data-n></summary><div data-g></div></details>
      <details class="fx-mais"><summary>Mensagens prontas</summary><select data-pb aria-label="Mensagem pronta"><option value="">Escrever a minha</option></select></details>
      <label>Mensagem<textarea name="texto" rows="3" maxlength="3800">${esc(inicial)}</textarea></label>
      <div class="comp-anexos">${[['Foto', 'image/*'], ['Vídeo', 'video/*'], ['Ficheiro', '']].map(([n, a]) => `<button type="button" class="btn ghost" data-anexo="${a}">${n}</button>`).join('')}</div><p class="muted small" data-escolhido></p>
      
      <div class="comp-canais"><label><input type="checkbox" data-v="whatsapp" checked> WhatsApp</label><label><input type="checkbox" data-v="email"> E-mail</label></div>
      <label data-ass hidden>Assunto<input name="assunto" value="Uma mensagem de Xirimbimbi" maxlength="150"></label>
      <div class="comp-wa" data-wa></div><button type="button" class="btn" data-envia>Enviar</button>
      <details class="comp-mais"><summary>Cupão, anexo e envio pelo painel</summary>
        <label>Juntar cupão<select data-cup><option value="">Sem cupão</option></select></label><p class="muted small" data-cup-aviso></p>
        <label>Anexo (foto, vídeo, áudio ou documento)<input type="file" name="ficheiro"></label>
        <p><button type="button" class="btn ghost" data-rec hidden>Gravar áudio</button> <span data-r></span></p>
        <details class="fx-mais"><summary>Envio pela API</summary><label>Modelo aprovado<input name="modelo"></label>
        <button type="button" class="btn ghost" data-env="whatsapp">Enviar pelo painel</button></details>
        <div data-anexos></div></details>
      ${caixa.id === 'cm-ficha' ? '' : '<button type="button" class="btn ghost" data-ag>Agendar follow-up</button>'}<div data-e role="status"></div></form>`;
    if (chat) emChat($('form', caixa));
    const f = $('form', caixa), file = f.elements.ficheiro, rec = $('[data-rec]', f), out = $('[data-e]', f), campo = f.elements.texto, zona = $('[data-wa]', f);
    let gravado = null;
    f.onsubmit = e => e.preventDefault();
    // Os botões do WhatsApp são ligações verdadeiras, actualizadas a cada letra: abrem sempre o contacto certo.
    const ligacoes = () => {
      const falta = (campo.value.match(/\{(?!nome\})[^}\n]{1,30}\}|\[[^\]\n]{1,30}\]/gi) || [])[0];
      zona.innerHTML = (falta ? `<p class="danger small">Falta preencher ${esc(falta)} na mensagem.</p>` : '') + (gente.map(c => {
        const href = window.XiriLigacaoWA(c.phone, window.XiriTexto(campo.value, c.name).trim()), quem = c.name || c.email || c.phone || 'contacto';
        return href ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="${esc(href)}" data-c="${esc(c.id)}">Abrir no WhatsApp: ${esc(quem)} <small>+${esc(window.XiriNumero(c.phone))}</small></a>`
          : `<p class="muted small">${esc(quem)}: sem número de telefone válido. Corrige em "Editar e gerir".</p>`;
      }).join('') || '<p class="muted small">Sem destinatários.</p>');
    };
    zona.onclick = e => {
      const a = e.target.closest('a[data-c]'); if (!a) return;
      const c = gente.find(x => String(x.id) === a.dataset.c); a.classList.add('feito');
      const escrito = window.XiriTexto(campo.value, c.name).trim();
      sb.from('interactions').insert({ contact_id: c.id, channel: 'whatsapp', direction: 'nota', body: 'Aberto no WhatsApp: ' + escrito, author: user.id }).then(r => { if (r.error) console.warn(r.error.message); });
      // No chat fica o balão. O envio confirma-se no próprio WhatsApp.
      if (chat && escrito) setTimeout(() => { balao(escrito, 'Aberta no WhatsApp'); campo.value = ''; ligacoes(); }, 300);
    };
    const lista = () => {
      $('[data-n]', caixa).textContent = gente.length === 1 ? 'Para: ' + (gente[0].name || gente[0].email || gente[0].phone) : gente.length + ' destinatários';
      $('[data-g]', caixa).innerHTML = gente.map(c => `<p>${esc([c.name, c.email, c.phone].filter(Boolean).join(' · '))}${c.consent_marketing ? '' : ' <small class="muted">· sem consentimento para campanhas</small>'} <button type="button" class="btn ghost" data-x="${esc(c.id)}">Retirar</button></p>`).join('');
      $$('[data-x]', caixa).forEach(b => b.onclick = () => { gente = gente.filter(c => String(c.id) !== b.dataset.x); lista(); });
      ligacoes();
    };
    campo.oninput = ligacoes; lista();
    const quer = v => $(`[data-v=${v}]`, f).checked;
    const canais = () => { $('[data-ass]', f).hidden = !quer('email'); zona.hidden = !quer('whatsapp') || gente.length < 2; };
    $$('[data-v]', f).forEach(x => x.onchange = canais); canais();
    const todas = (await soft(sb.from('playbook').select('*').eq('active', true).order('sort').order('title'))) || [];
    todas.splice(0, todas.length, ...todas.filter(r => r.category !== 'Grupos WhatsApp'));
    const prontas = todas.filter(r => op.especial || r.category !== CAT_ESP).sort((a, b) => (b.category === CAT_ESP) - (a.category === CAT_ESP) || /^whatsapp/i.test(b.category) - /^whatsapp/i.test(a.category));
    const pb = $('[data-pb]', f);
    [...new Set(prontas.map(r => r.category))].forEach(cat => { const g = document.createElement('optgroup'); g.label = cat; prontas.forEach((r, i) => { if (r.category === cat) g.append(new Option((cat === CAT_ESP ? 'Especial: ' : '') + r.title, i)); }); pb.append(g); });
    pb.onchange = () => { const r = prontas[pb.value]; campo.value = r ? r.body : inicial; bloco = ''; $('[data-cup]', f).value = ''; ligacoes(); };
    const cups = ((await soft(sb.from('cupoes').select('*').order('slot'))) || []).filter(k => k.activo && k.codigo && (!k.ate || k.ate >= new Date(Date.now() + 36e5).toISOString().slice(0, 10)));
    const cup = $('[data-cup]', f); cup.insertAdjacentHTML('beforeend', cups.map((k, n) => `<option value="${n}">${esc(k.nome)}: ${k.percentagem}%</option>`).join(''));
    if (!cups.length) $('[data-cup-aviso]', f).textContent = 'Não há cupão activo. Cria-o na Hotmart e activa-o em "Membros especiais", "Cupões".';
    var bloco = '';
    cup.onchange = () => { const k = cups[cup.value]; const v = (bloco ? campo.value.replace(bloco, '') : campo.value).replace(/\s+$/, ''); bloco = k ? `\n\nTens ${k.percentagem}% de desconto. Código: ${k.codigo}${k.link ? '\nComprar: ' + k.link : ''}${k.ate ? '\nVálido até ' + k.ate.split('-').reverse().join('/') + '.' : ''}` : ''; campo.value = v + bloco; ligacoes(); };
    window.XiriAnexos($('[data-anexos]', f), () => window.XiriTexto(campo.value, gente.length === 1 ? gente[0].name : '').trim());
    rec.hidden = !window.XiriTipoAudio();
    let mr; rec.onclick = () => run(async () => { if (mr?.state === 'recording') return mr.stop(); const s = await navigator.mediaDevices.getUserMedia({ audio: true }), partes = []; mr = new MediaRecorder(s, { mimeType: window.XiriTipoAudio() }); mr.ondataavailable = e => partes.push(e.data); mr.onstop = () => { s.getTracks().forEach(t => t.stop()); const tp = window.XiriTipoAudio(); gravado = new File(partes, 'audio.' + (tp === 'audio/mp4' ? 'm4a' : 'webm'), { type: tp }); rec.classList.remove('gravando'); rec.textContent = 'Gravar de novo'; $('[data-r]', f).textContent = 'Áudio gravado.'; }; mr.start(); rec.classList.add('gravando'); rec.textContent = 'Parar'; });
    if ($('[data-ag]', f)) $('[data-ag]', f).onclick = () => run(async () => marcarVarios(await pessoasContacto(gente.map(c => c.id))));
    const enviar = (botao, canal) => run(async () => {
      const anexo = gravado || file.files[0] || null, texto = val(f, 'texto'), modelo = val(f, 'modelo');
      if (!gente.length) return toast('Não há destinatários.', true);
      if (!texto && !anexo && !modelo) return toast('Escreve a mensagem.', true);
      if (!confirm(`Enviar a ${gente.length} pessoa(s) por ${canal === 'email' ? 'e-mail' : 'WhatsApp'}?`)) return;
      botao.disabled = true; out.textContent = ''; const chave = crypto.randomUUID();
      for (const c of gente) {
        const msg = window.XiriTexto(texto, c.name), d = new FormData();
        const campos = canal === 'email' ? { canal, contacto: c.id, assunto: val(f, 'assunto'), texto: msg, assinado: '1' } : { canal, tipo: 'contacto', id: c.id, chave, texto: msg, modelo };
        Object.entries(campos).forEach(([k, v]) => d.append(k, v)); if (anexo) d.append('ficheiro', anexo);
        const falta = canal === 'email' ? !c.email && 'sem e-mail' : !c.phone && 'sem telefone';
        const r = falta ? null : await chamar(canal === 'email' ? '/api/enviar-mensagem' : '/api/canais/enviar', d);
        const ok = r && r.ok && (canal === 'email' || r.j.estado === 'enviado');
        out.insertAdjacentHTML('beforeend', `<p>${esc(c.name || c.email || c.phone)}: ${ok ? 'enviado' : 'não enviado, ' + esc(falta || r.j.erro || 'erro')}</p>`);
      }
      botao.disabled = false;
      // Só limpa quando tudo seguiu; se algo falhar, o texto fica para tentar de novo.
      if (!out.textContent.includes('não enviado')) { el(f, 'texto').value = ''; file.value = ''; gravado = null; out.insertAdjacentHTML('afterbegin', '<p class="enviado-ok"><b>Mensagem enviada.</b></p>'); toast('Mensagem enviada.');
        if (texto) balao(texto, 'Enviada agora'); }
    });
    $$('[data-env]', f).forEach(b => b.onclick = () => enviar(b, b.dataset.env));
    $('[data-envia]', f).onclick = e => {
      const w = quer('whatsapp'), m = quer('email');
      if (!w && !m) return toast('Escolhe WhatsApp, e-mail ou os dois.', true);
      // O WhatsApp abre logo no toque (o navegador bloqueia janelas abertas depois de esperar).
      if (w) { const a = $$('a[data-c]', zona); if (gente.length === 1) { if (a[0]) a[0].click(); else toast('Sem número de telefone válido.', true); } else toast('Toca em cada nome para abrir no WhatsApp.'); }
      if (m) enviar(e.target, 'email');
    };
  }
  function balao(texto, nota) {
    const conv = $('.conv'); if (!conv) return;
    conv.querySelector('p.vazio')?.remove();
    const p = document.createElement('p'); p.className = 'eu'; p.textContent = texto; const h = document.createElement('small'); h.textContent = nota; p.append(h); conv.append(p); conv.scrollTop = conv.scrollHeight;
  }
  // A mesma caixa de envio, arrumada como barra de conversa: o que se usa pouco fica atrás do "+".
  function emChat(f) {
    f.classList.add('chatbar');
    const campo = f.elements.texto, envia = $('[data-envia]', f), mais = document.createElement('div'), botao = document.createElement('button'), linha = document.createElement('div');
    mais.className = 'cb-mais'; mais.hidden = true; botao.type = 'button'; botao.className = 'cb-abrir'; botao.textContent = '+'; botao.setAttribute('aria-label', 'Anexos e mensagens prontas'); botao.onclick = () => { mais.hidden = !mais.hidden; };
    linha.className = 'cb-linha'; campo.rows = 1; campo.placeholder = 'Mensagem'; campo.setAttribute('aria-label', 'Mensagem');
    envia.textContent = '➤'; envia.setAttribute('aria-label', 'Enviar');
    campo.closest('label').replaceWith(linha); linha.append(botao, campo, envia);
    mais.append(...[$('.fx-mais', f), $('.comp-anexos', f), $('.comp-mais', f)].filter(Boolean));
    linha.before($('.comp-canais', f)); linha.after($('[data-escolhido]', f), mais);
    $('[data-d]', f).hidden = true;
  }
  const pessoasContacto = async ids => ids.length ? (await q(sb.from('contacts').select('id,name,email,phone').in('id', ids))).map(c => ({ nome: c.name || c.email || c.phone, email: c.email, tel: c.phone })) : [];
  // Barra única de todas as listas de pessoas: escolher uma, várias ou todas e enviar ou agendar.
  function barraMassa(caixa, itens, chaveDe, fonte = 'contacto', pessoasDe = pessoasContacto, op = {}) {
    const marcados = new Set();
    const barra = document.createElement('div'); barra.className = 'bar massa';
    barra.innerHTML = `<label class="chk"><input type="checkbox" data-todos> Seleccionar todos</label><b data-n>0 seleccionados</b><button type="button" class="btn" data-c="email">E-mail</button>${fonte === 'contacto' ? '<button type="button" class="btn" data-c="whatsapp">WhatsApp</button>' : ''}<button type="button" class="btn ghost" data-ag>Agendar follow-up</button>`;
    caixa.before(barra);
    const contar = () => { barra.querySelector('[data-n]').textContent = marcados.size + ' seleccionados'; };
    const agir = async (accao, chaves) => {
      if (!chaves.length) return toast('Selecciona pelo menos uma pessoa.', true);
      if (accao === 'agendar') return marcarVarios(await pessoasDe(chaves));
      if (fonte !== 'contacto') return go('envios', { fonte, ids: chaves, canal: accao });
      await compor(op.contactos ? await op.contactos(chaves) : chaves, accao);
    };
    const botao = (texto, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost'; b.textContent = texto; b.onclick = e => { e.preventDefault(); e.stopPropagation(); run(fn); }; return b; };
    (op.extra || []).forEach(([texto, fn]) => barra.append(botao(texto, async () => { if (!marcados.size) return toast('Selecciona pelo menos uma pessoa.', true); await fn([...marcados]); })));
    const por = () => itens().forEach(d => {
      const k = chaveDe(d); if (!k || d.querySelector('.bm')) return;
      const c = document.createElement('input'); c.type = 'checkbox'; c.className = 'bm'; c.value = k; c.checked = marcados.has(k); c.setAttribute('aria-label', 'Seleccionar');
      c.onclick = e => e.stopPropagation(); c.onchange = () => { c.checked ? marcados.add(k) : marcados.delete(k); contar(); };
      (d.tagName === 'TR' ? d.cells[0] : d).prepend(c);
      const a = document.createElement('div'); a.className = 'acoes';
      a.append(botao('E-mail', () => agir('email', [k])));
      if (fonte === 'contacto') a.append(botao('WhatsApp', () => agir('whatsapp', [k])));
      a.append(botao('Agendar', () => agir('agendar', [k])));
      (d.tagName === 'TR' ? d.cells[d.cells.length - 1] : d).append(a);
    });
    por(); new MutationObserver(por).observe(caixa, { childList: true });
    barra.querySelector('[data-todos]').onchange = e => itens().filter(d => !d.hidden).forEach(d => { const c = d.querySelector('.bm'); if (c) { c.checked = e.target.checked; c.onchange(); } });
    barra.querySelectorAll('[data-c]').forEach(b => b.onclick = () => run(() => agir(b.dataset.c, [...marcados])));
    barra.querySelector('[data-ag]').onclick = () => run(() => agir('agendar', [...marcados]));
  }

  /* ---------- A minha conta: tudo num só lugar ---------- */
  async function viewConta() {
    const { data } = await sb.auth.getUser(); const u = data.user || {};
    const fl = await sb.auth.mfa.listFactors();
    const ver = ((fl.data && fl.data.totp) || []).filter(f => f.status === 'verified');
    const quando = d => d ? new Date(d).toLocaleString('pt-PT') : '—';
    const caixa = (t, c) => `<div class="panel"><h3 style="margin-top:0">${t}</h3>${c}</div>`;
    $('#view').innerHTML = '<h2>A minha conta</h2>'
      + caixa('Os meus dados', `<form id="fn"><label>Nome<input name="nome" maxlength="80" value="${esc(u.user_metadata?.nome || '')}"></label><button class="btn">Guardar nome</button></form><p>E-mail: <b>${esc(u.email || '')}</b></p><p class="small muted">Conta criada: ${quando(u.created_at)}<br>Última entrada: ${quando(u.last_sign_in_at)}</p>`)
      + caixa('Palavra-passe', '<form id="fp"><label>Nova palavra-passe (mínimo 12 caracteres)<input name="pw" type="password" minlength="12" required autocomplete="new-password"></label><button class="btn">Mudar palavra-passe</button></form>')
      + caixa('Autenticação de dois factores', ver.length ? '<p>Activa. Ao entrar, é pedido o código da aplicação de autenticação.</p>' : '<p class="danger">Não está activa.</p><button class="btn" id="enroll">Activar</button><div id="enrollbox"></div>')
      + caixa('Aparelhos com a conta aberta', '<p>A conta de administrador pode estar aberta em vários aparelhos.</p><p><button class="btn ghost" data-sair="local">Sair neste aparelho</button> <button class="btn ghost" data-sair="others">Fechar nos outros aparelhos</button> <button class="btn ghost" data-sair="global">Sair em todos</button></p>')
      + '<div id="pn"></div>'
      + caixa('Cópia de segurança', '<p>Descarrega os dados do site para o teu computador.</p><button class="btn" id="backup">Descarregar cópia</button>');
    window.PushUI($('#pn'), chamar);
    $('#backup').onclick = () => run(backup);
    $('#fn').addEventListener('submit', e => { e.preventDefault(); run(async () => { const r = await sb.auth.updateUser({ data: { nome: val(e.target, 'nome') } }); if (r.error) throw r.error; toast('Nome guardado.'); }); });
    $('#fp').addEventListener('submit', e => { e.preventDefault(); run(async () => { const r = await sb.auth.updateUser({ password: el(e.target, 'pw').value }); if (r.error) throw r.error; e.target.reset(); toast('Palavra-passe alterada.'); }); });
    $$('[data-sair]').forEach(b => b.onclick = () => run(async () => { const s = b.dataset.sair; const r = await sb.auth.signOut({ scope: s }); if (r.error) throw r.error; if (s === 'others') toast('Os outros aparelhos foram desligados.'); else location.reload(); }));
    const en = $('#enroll');
    if (en) en.addEventListener('click', () => run(async () => {
      const r = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Painel ' + new Date().toISOString().slice(0, 10) });
      if (r.error) throw r.error;
      $('#enrollbox').innerHTML = `<p>1. Abre a aplicação de autenticação e lê este QR code (ou escreve o código manualmente).</p><img src="${esc(r.data.totp.qr_code)}" alt="QR code" width="190" height="190" style="background:#fff;padding:8px;border-radius:8px"><p class="small muted">Código manual: <b>${esc(r.data.totp.secret)}</b></p><form id="fv" class="row"><label style="margin:0">2. Código de 6 dígitos<input name="code" inputmode="numeric" maxlength="6" required></label><button class="btn" type="submit">Confirmar</button></form>`;
      $('#fv').addEventListener('submit', ev => { ev.preventDefault(); run(async () => { const ch = await sb.auth.mfa.challenge({ factorId: r.data.id }); if (ch.error) throw ch.error; const v = await sb.auth.mfa.verify({ factorId: r.data.id, challengeId: ch.data.id, code: val(ev.target, 'code') }); if (v.error) throw new Error('Código incorrecto.'); toast('Autenticação de dois factores activada.'); go('conta'); }); });
    }));
  }
  async function abrirAviso() {
    const u = new URLSearchParams(location.search), v = u.get('ver'), id = u.get('id');
    if (!v) return;
    history.replaceState(null, '', location.pathname);
    if (v === 'contacts') { go('contactos'); await openContact(id); }
    else if (v === 'orders') { go('enc-livro'); await openOrder(id); }
    else if (v === 'agendamentos') { go('agenda'); await agenda().abrirId(id); }
    else if (v === 'leitores') go('leitores');
    else go(v === 'journey_entitlements' ? 'acessos' : v === 'comentarios' ? 'comentarios' : 'mensagens');
  }
  // Com o painel já aberto, o aviso abre o registo sem recarregar a página.
  let aOuvir = false;
  function ouvirAvisos() {
    if (aOuvir || !('serviceWorker' in navigator)) return; aOuvir = true;
    navigator.serviceWorker.addEventListener('message', e => {
      const url = String(e.data?.abrir || ''); if (!url.startsWith('/admin/')) return;
      history.replaceState(null, '', url); closeModal(); run(abrirAviso);
    });
    navigator.serviceWorker.startMessages();
    navigator.serviceWorker.register('/admin/sw-push.js').then(r => r.update()).catch(() => {});
  }
  async function viewAgenda() { await agenda().ver(); }

  async function viewIntegracoes() {
    $('#view').innerHTML = '<h2>Integrações</h2><p class="muted">A verificar…</p>';
    const r = await api('/api/canais/diagnostico');
    if (!r.j || !r.j.linhas) { $('#view').innerHTML = `<h2>Integrações</h2><div class="panel warn">Não foi possível verificar (erro ${esc(r.status)}). ${esc((r.j && r.j.erro) || 'A pasta functions/api/canais tem de estar publicada no Cloudflare.')}</div>`; return; }
    $('#view').innerHTML = `<h2>Integrações</h2><div class="wrap-x"><table><tbody>${r.j.linhas.map(x => `<tr><td>${esc(x.nome)}</td><td><span class="pill ${x.ok ? 'active' : 'cancelado'}">${x.ok ? 'OK' : 'Falta'}</span></td><td class="small muted">${esc(x.ajuda)}</td></tr>`).join('')}</tbody></table></div><p class="muted small">Endereço do webhook para a Meta: ${esc(location.origin)}/api/canais/whatsapp</p><h3>Últimas tentativas</h3>${(r.j.ultimas || []).map(x => `<p>${pill(EST_COM, x.estado)} ${x.canal === 'email' ? 'E-mail' : 'WhatsApp'} · ${dt(x.criado)} <span class="muted small">${esc(x.erro || '')}</span></p>`).join('') || '<p class="muted">Sem tentativas.</p>'}`;
  }

  async function viewDiag() {
    $('#view').innerHTML = '<h2>Diagnóstico</h2><p class="muted">A verificar o site, a base de dados e o e-mail…</p>';
    const r = await api('/api/admin/health');
    if (!r.j || !r.j.checks) {
      $('#view').innerHTML = `<h2>Diagnóstico</h2><div class="panel warn"><b>Não foi possível correr o diagnóstico.</b> ${esc(explainApi(r))}<p class="hint">Se o erro é 404, a pasta "functions" não está a ser publicada pelo Cloudflare Pages: é isso que faz o formulário "Falar comigo" e os acessos falharem.</p></div>`;
      return;
    }
    const cs = r.j.checks, bad = cs.filter(c => c.status === 'falta'), warn = cs.filter(c => c.status === 'aviso');
    const groups = [...new Set(cs.map(c => c.group))];
    $('#view').innerHTML = `<h2>Diagnóstico</h2>
      ${bad.length ? `<div class="panel warn"><b>${bad.length} ${bad.length === 1 ? 'problema encontrado' : 'problemas encontrados'}.</b> Corrige pela ordem em que aparecem.</div>` : `<div class="panel note"><b>Tudo o que foi possível verificar está correcto.</b>${warn.length ? ' Há ' + warn.length + ' aviso(s).' : ''}</div>`}
      <div class="bar"><button class="btn" id="again">Verificar de novo</button></div>
      ${groups.map(g => `<h3>${esc(g)}</h3><div class="wrap-x"><table><tbody>${cs.filter(c => c.group === g).map(c => `<tr><td style="width:46%">${esc(c.label)}</td><td style="width:90px"><span class="pill ${c.status === 'ok' ? 'active' : c.status === 'aviso' ? 'pendente' : 'cancelado'}">${c.status === 'ok' ? 'OK' : c.status === 'aviso' ? 'Aviso' : 'Falta'}</span></td><td class="small muted">${esc(c.help)}</td></tr>`).join('')}</tbody></table></div>`).join('')}
      <div class="panel"><h3 style="margin-top:0">Como corrigir uma tabela ou função em falta (Supabase)</h3><ol><li>Abre o Supabase, escolhe o projecto e clica em <b>SQL Editor</b> (menu à esquerda).</li><li>Clica em <b>New query</b>.</li><li>Abre o ficheiro <b>database/ATUALIZAR-TUDO.sql</b> do projecto, copia todo o texto e cola na janela.</li><li>Clica em <b>Run</b>. No fim aparece uma tabela: todas as linhas devem dizer <b>OK</b>.</li><li>Volta aqui e clica em <b>Verificar de novo</b>.</li></ol><p class="hint">Se aparecer uma mensagem que começa por "FALTA A ESTRUTURA BASE", corre primeiro database/schema-v2.sql e depois database/jornada-expansion-v1.sql. O guia completo está em GUIA-CONFIGURACAO.md.</p></div>
      <div class="panel"><h3 style="margin-top:0">Como mudar uma variável no Cloudflare</h3><ol><li>Cloudflare, Workers e Pages, escolhe o projecto do site.</li><li>Settings, Variables and Secrets, clica em Add (ou no lápis para editar).</li><li>Guarda e faz um novo deploy (Deployments, Retry deployment) para a alteração entrar em vigor.</li></ol></div>`;
    $('#again').addEventListener('click', () => run(viewDiag));
  }

  /* ---------- Regista pedido (nova encomenda) ---------- */
  async function openNewOrder(contactId, kind) {
    let [cs, ps] = await Promise.all([q(sb.from('contacts').select('id,name,phone').order('name').limit(1000)), q(sb.from('products').select('*').eq('active', true).order('name'))]);
    if (kind) ps = ps.filter(p => p.kind === kind);
    if (!ps.length) { toast('Ainda não há produtos deste tipo. Cria-os em Sistema > Produtos.', true); return; }
    openModal(`<h2>Registar pedido</h2><p class="muted small">Usa isto quando alguém pede por WhatsApp, telefone ou pessoalmente. Fica registado para acompanhares o pagamento e a entrega.</p>
      <form id="f"><h3>1. Quem pediu</h3><label>Pessoa<select name="contact">${cs.map(c => `<option value="${c.id}"${c.id === contactId ? ' selected' : ''}>${esc(c.name || 'Sem nome')} (${esc(c.phone || 'sem telefone')})</option>`).join('')}<option value="__new"${!cs.length ? ' selected' : ''}>Outra pessoa (nova)</option></select></label>
      <div id="newc" hidden><div class="grid2"><label>Nome<input name="nname"></label><label>Telefone / WhatsApp com indicativo (opcional)<input name="nphone" placeholder="+244 9XX XXX XXX"></label></div></div>
      <h3>2. O que pediu</h3><div class="grid2"><label>Produto<select name="product">${ps.map(p => `<option value="${p.id}" data-price="${p.price_kz == null ? '' : p.price_kz}" data-kind="${p.kind}">${esc(p.name)}</option>`).join('')}</select></label><label>Quantidade<input name="quantity" type="number" min="1" max="50" value="1" required></label><label>Valor total em Kz<input name="amount" type="number" min="0" step="0.01"></label></div>
      <h3>3. Como recebe</h3><div class="grid2"><label>Entrega<select name="delivery">${opts(DELIV, 'entrega')}</select></label></div><label>Morada, ponto de levantamento ou notas<textarea name="details"></textarea></label>
      <button class="btn" type="submit">Registar pedido</button><p class="hint">O sistema gera sozinho o número do pedido. Depois registas o pagamento dentro do pedido.</p></form>`);
    const f = $('#f'), sync = () => { $('#newc').hidden = val(f, 'contact') !== '__new'; };
    el(f, 'contact').addEventListener('change', sync); sync();
    const auto = () => { const o = el(f, 'product').selectedOptions[0]; if (o.dataset.price !== '' && !el(f, 'amount').dataset.touched) el(f, 'amount').value = Number(o.dataset.price) * Number(el(f, 'quantity').value || 1); if (o.dataset.kind === 'journey') el(f, 'delivery').value = 'digital'; };
    el(f, 'product').addEventListener('change', auto); el(f, 'quantity').addEventListener('input', auto); el(f, 'amount').addEventListener('input', () => { el(f, 'amount').dataset.touched = '1'; }); auto();
    f.addEventListener('submit', e => { e.preventDefault(); run(async () => {
      let cid = val(f, 'contact');
      if (cid === '__new') {
        const norm = val(f, 'nphone').replace(/\D/g, ''); if (!val(f, 'nname')) throw new Error('Indica o nome da pessoa.'); if (norm && norm.length < 7) throw new Error('O telefone parece incompleto. Corrige-o ou deixa o campo vazio.');
        const c = (await acharRepetido({ phone_norm: norm })) || await q(sb.from('contacts').insert({ name: val(f, 'nname'), phone: norm ? '+' + norm : null, phone_norm: norm || null, origin: 'painel', status: 'em_processo_de_compra' }).select('id').single()); cid = c.id;
      }
      const r = await q(sb.from('orders').insert({ contact_id: cid, product_id: val(f, 'product'), quantity: Number(val(f, 'quantity')), delivery_method: val(f, 'delivery') || null, delivery_details: val(f, 'details') || null, amount_kz: num(val(f, 'amount')) }).select('id').single());
      toast('Pedido registado.'); closeModal(); go(ordKind === 'journey' ? 'enc-jornada' : 'enc-livro'); openOrder(r.id);
    }); });
  }

  boot();
})();

(function () { // arrastar para abrir e fechar o menu
  let x, y;
  addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const s = document.querySelector('#side'), t = document.querySelector('#navtoggle');
    if (!s || !t || innerWidth > 800) return;
    if (s.classList.contains('open') ? dx < 0 : dx > 0 && x < 40) t.click();
  }, { passive: true });
})();

// Filtro da conversa na ficha.
document.addEventListener('click', e => { const b = e.target.closest('[data-canal]'); if (!b) return; document.querySelectorAll('#modal-body .conv p').forEach(p => p.hidden = !!b.dataset.canal && p.dataset.c !== b.dataset.canal); });

// Limpeza: textos explicativos longos ficam atrás de um "?". Avisos (.warn) não mudam.
new MutationObserver(() => document.querySelectorAll('#view p.hint, #view p.muted, #modal-body p.hint, #modal-body p.muted').forEach(p => {
  if (p.dataset.curto || p.textContent.length < 90 || p.closest('.warn, details') || p.querySelector('input,button,a,select')) return;
  p.dataset.curto = 1; const d = document.createElement('details'), s = document.createElement('summary'); d.className = 'ajuda'; s.textContent = '?'; s.setAttribute('aria-label', 'Explicação'); p.before(d); d.append(s, p);
})).observe(document.body, { childList: true, subtree: true });

// Telemóvel: cada linha de tabela passa a cartão, com o nome da coluna em cada valor.
new MutationObserver(() => document.querySelectorAll('#view table, #modal-body table').forEach(t => {
  const nomes = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim()); if (!nomes.length) return;
  t.classList.add('cartoes'); t.querySelectorAll('tbody tr').forEach(r => [...r.children].forEach((c, i) => { if (c.dataset.r == null) c.dataset.r = nomes[i] || ''; }));
})).observe(document.body, { childList: true, subtree: true });
