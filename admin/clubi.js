/* CLUBI no painel. A segurança está na base de dados (RLS): só administradores conseguem estas operações. */
window.ClubiAdmin = async function (A, seccao = 'geral') {
  const { sb, $, $$, esc, q, run, toast, openModal, closeModal, imgField, bindImgFields } = A;
  const SECS = [['geral', 'Visão geral'], ['capas', 'Capas'], ['membros', 'Membros'], ['entradas', 'Convites e vagas'], ['newsletter', 'Newsletter'], ['votacoes', 'Votações'], ['calendario', 'Calendário e encontros'], ['lancamentos', 'Lançamentos'], ['podcast', 'Podcast'], ['youtube', 'YouTube'], ['apoios', 'Apoios'], ['config', 'Configurações']];
  const dt = s => s ? new Date(s).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const local = s => { if (!s) return ''; const d = new Date(s); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const ir = s => run(() => window.ClubiAdmin(A, s));
  const tabela = (cab, linhas) => linhas.length ? `<div class="wrap-x"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table></div>` : '<div class="panel"><p class="muted">Ainda não há registos.</p></div>';
  const pill = (t, bom) => `<span class="pill ${bom ? 'active' : 'pendente'}">${esc(t)}</span>`;
  const ACESSO = [['publico', 'Público'], ['clubi', 'Exclusivo CLUBI'], ['youtube', 'Exclusivo YouTube Membership']];
  const nomeDe = (l, v) => (l.find(x => x[0] === v) || [v, v])[1];

  // Formulário genérico: [campo, rótulo, tipo, opções].
  function campo([n, l, t = 'text', o], r) {
    const v = r[n] ?? '';
    if (t === 'image') return imgField(n, l, v, 'clubi');
    if (t === 'audio') return `<label>Carregar áudio (MP3 ou M4A, até 50 MB)<input type="file" data-audio="${n}" accept="audio/*"></label><label>${l}<input name="${n}" type="url" value="${esc(v)}"></label>`;
    if (t === 'area') return `<label>${l}<textarea name="${n}" rows="${o || 4}">${esc(v)}</textarea></label>`;
    if (t === 'select') return `<label>${l}<select name="${n}">${o.map(([k, x]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
    if (t === 'check') return `<label class="chk"><input type="checkbox" name="${n}" ${v ? 'checked' : ''}> ${l}</label>`;
    return `<label>${l}<input name="${n}" type="${t}" ${t === 'number' ? 'step="any"' : ''} value="${esc(t === 'datetime-local' ? local(v) : v)}" ${o === 'obrigatorio' ? 'required' : ''}></label>`;
  }
  const lerForm = (f, campos) => Object.fromEntries(campos.map(([n, , t = 'text']) => { const e = f.elements[n]; if (t === 'check') return [n, e.checked]; const v = e.value.trim(); return [n, v === '' ? null : t === 'number' ? Number(v) : t === 'datetime-local' ? new Date(v).toISOString() : v]; }));
  function ficha(titulo, tabelaNome, campos, r, depois, extra = '') {
    openModal(`<h2>${titulo}</h2><form id="cf">${campos.map(c => campo(c, r)).join('')}<div class="row"><button class="btn" type="submit">Guardar</button>${r.id ? '<button class="btn red" type="button" id="apagar">Eliminar</button>' : ''}</div></form>${extra}`);
    const f = $('#cf'); bindImgFields(f);
    $$('[data-audio]', f).forEach(i => { i.onchange = () => run(async () => {
      const a = i.files[0], b = f.querySelector('[type=submit]'); if (!a) return;
      if (a.size > 52428800) return toast('O ficheiro passa dos 50 MB.', true);
      b.disabled = true; toast('A carregar o áudio…');
      try { const p = `${crypto.randomUUID()}.${a.name.split('.').pop().toLowerCase()}`; await q(sb.storage.from('clubi-audio').upload(p, a, { contentType: a.type })); f.elements[i.dataset.audio].value = sb.storage.from('clubi-audio').getPublicUrl(p).data.publicUrl; toast('Áudio carregado. Guarda o episódio.'); } finally { b.disabled = false; }
    }); });
    f.onsubmit = e => { e.preventDefault(); run(async () => { const d = lerForm(f, campos); Object.keys(d).forEach(k => { if (d[k] === null && ['publicar_em', 'abre_em', 'data', 'ordem'].includes(k)) delete d[k]; }); const [g] = await q(r.id ? sb.from(tabelaNome).update(d).eq('id', r.id).select() : sb.from(tabelaNome).insert(d).select()); closeModal(); toast('Guardado.'); depois(); await avisarMembros(tabelaNome, g); }); };
    const a = $('#apagar'); if (a) a.onclick = () => { if (!a.dataset.ok) { a.dataset.ok = 1; a.textContent = 'Confirmar que eliminas'; return; } run(async () => { await q(sb.from(tabelaNome).delete().eq('id', r.id)); closeModal(); toast('Eliminado.'); depois(); }); };
  }
  // Newsletter e podcast: publicar avisa os membros (site e e-mail), uma só vez por pessoa. Só conteúdos dos últimos 7 dias.
  async function avisarMembros(t, g) {
    const tipo = { clubi_posts: 'post', clubi_episodios: 'episodio', clubi_eventos: 'evento' }[t]; if (!tipo || !g) return;
    if (tipo === 'evento' && !(g.tipo === 'encontro' && g.estado === 'publicado' && new Date(g.inicio) > new Date())) return;
    const quando = new Date(tipo === 'post' ? g.publicar_em : g.data), idade = Date.now() - quando;
    if (tipo !== 'evento' && (!(tipo === 'post' ? g.estado === 'publicado' : g.publicado) || idade < 0 && tipo === 'post' || idade > 7 * 864e5)) return;
    let n = 0;
    for (let i = 0; i < 40; i++) {
      const s = (await sb.auth.getSession()).data.session;
      const r = await fetch('/api/clubi/avisar', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ tipo, evento_id: g.id, grupo: 'todos' }) }).then(x => x.json());
      if (!r.ok) throw new Error(r.error);
      n += r.enviados; if (!r.restantes) { toast(`${r.avisos} membros avisados, ${n} e-mails.`); break; }
    }
  }
  // Lista com botão "Novo" e edição ao tocar na linha.
  function lista(alvo, { titulo, botao, tabelaNome, campos, rows, cab, linha, novo, sec }) {
    alvo.insertAdjacentHTML('beforeend', `<h3>${titulo}</h3><div class="bar"><button class="btn" data-novo="${tabelaNome}">${botao}</button></div>${tabela(cab, rows.map(r => `<tr class="click" data-t="${tabelaNome}" data-id="${esc(r.id)}">${linha(r).map(x => `<td>${x}</td>`).join('')}</tr>`))}`);
    $(`[data-novo="${tabelaNome}"]`, alvo).onclick = () => ficha(botao, tabelaNome, campos, novo || {}, () => ir(sec));
    $$(`tr[data-t="${tabelaNome}"]`, alvo).forEach(tr => { tr.onclick = () => ficha('Editar', tabelaNome, campos, rows.find(x => x.id === tr.dataset.id), () => ir(sec)); });
  }

  $('#view').innerHTML = `<h2>CLUBI</h2><div class="bar chips">${SECS.map(([k, n]) => `<button class="btn" type="button" data-s="${k}" aria-pressed="${k === seccao}">${n}</button>`).join('')}</div><div id="cb"><p class="muted">A carregar…</p></div>`;
  $$('#view [data-s]').forEach(b => { b.onclick = () => ir(b.dataset.s); });
  const C = $('#cb');
  try { await q(sb.from('clubi_config').select('id')); } catch { C.innerHTML = '<div class="panel warn">Falta correr, no Supabase, database/fase-33-clubi-base.sql e database/fase-34-clubi-conteudos.sql.</div>'; return; }
  C.innerHTML = '';

  const V = {
    async geral() {
      const esp = (await sb.from('clubi_pedidos').select('*', { count: 'exact', head: true }).eq('estado', 'espera')).count || 0;
      const [m, ab, cv, yt, ap, ev, pr, posts, vot] = await Promise.all([q(sb.from('clubi_membros').select('estado,entrou_em')), q(sb.from('clubi_aberturas').select('*').eq('aberta', true)), q(sb.from('clubi_convites').select('usos,max_usos,activo')), q(sb.from('clubi_youtube').select('estado')), q(sb.from('clubi_apoios').select('estado')), q(sb.from('clubi_eventos').select('titulo,inicio').eq('estado', 'publicado').eq('tipo', 'encontro').gte('inicio', new Date().toISOString()).order('inicio')), q(sb.from('clubi_presencas').select('estado')), q(sb.from('clubi_posts').select('estado')), q(sb.from('clubi_votacoes').select('estado'))]);
      const c = (n, l, s) => `<button class="card" data-s="${s}"><b>${n}</b><span>${l}</span></button>`, activos = m.filter(x => x.estado === 'activo');
      C.innerHTML = `<div class="cards">${c(esp, 'À espera de autorização', 'entradas')}${c(activos.length, 'Membros activos', 'membros')}${c(activos.filter(x => Date.now() - new Date(x.entrou_em) < 30 * 864e5).length, 'Entradas em 30 dias', 'membros')}${c(ab.length ? 'Abertas' : 'Fechadas', 'Inscrições', 'entradas')}${c(cv.filter(x => x.activo && x.usos < x.max_usos).length, 'Convites por usar', 'entradas')}${c(posts.filter(x => x.estado === 'publicado').length, 'Newsletters', 'newsletter')}${c(vot.filter(x => x.estado === 'aberta').length, 'Votações abertas', 'votacoes')}${c(ev.length, 'Próximos encontros', 'calendario')}${c(pr.filter(x => x.estado === 'confirmada').length, 'Presenças confirmadas', 'calendario')}${c(ap.filter(x => x.estado === 'pendente').length, 'Apoios por confirmar', 'apoios')}${c(yt.filter(x => ['por_validar', 'pendente'].includes(x.estado)).length, 'YouTube por validar', 'youtube')}</div>`;
      $$('.card[data-s]', C).forEach(b => { b.onclick = () => ir(b.dataset.s); });
      await window.Crescimento.clube(sb, C);
    },
    async membros() {
      const rows = await q(sb.from('clubi_membros').select('*').order('entrou_em', { ascending: false }));
      C.innerHTML = `<div class="bar"><input id="ms" placeholder="Nome ou e-mail" aria-label="Pesquisar"><select id="mo" aria-label="Origem"><option value="">Todas as origens</option><option>convite</option><option>abertura</option><option>youtube</option><option>manual</option></select><select id="me" aria-label="Estado"><option value="">Todos os estados</option><option>activo</option><option>suspenso</option><option>removido</option><option>saiu</option></select></div><div id="mt"></div>`;
      const campos = [['nome', 'Nome'], ['tipo', 'Participa como', 'select', [['leitor', 'Leitor'], ['escritor', 'Escritor'], ['ambos', 'Ambos']]], ['pais', 'País'], ['em_angola', 'Está em Angola (pode confirmar presença)', 'check'], ['estado', 'Estado', 'select', [['activo', 'Activo'], ['suspenso', 'Suspenso'], ['removido', 'Removido'], ['saiu', 'Saiu por vontade própria']]], ['entrada_gratuita', 'Tem entrada gratuita própria (não depende do YouTube)', 'check'], ['nota_admin', 'Nota interna', 'area', 3]];
      const saidas = (await sb.from('clubi_saidas').select('*').order('criado', { ascending: false }).limit(100)).data || [];
      if (saidas.length) C.insertAdjacentHTML('beforeend', `<h3>Porque saíram</h3>${tabela(['Nome', 'Motivo', 'Mensagem', 'Data'], saidas.map(x => `<tr><td>${esc(x.nome)}</td><td>${esc(x.motivo || 'Não disse')}</td><td>${esc(x.texto || '')}</td><td>${dt(x.criado)}</td></tr>`))}`);
      const draw = () => {
        const s = $('#ms').value.toLowerCase(), o = $('#mo').value, e = $('#me').value;
        $('#mt').innerHTML = tabela(['Nome', 'Origem', 'Entrada', 'Estado'], rows.filter(r => (!o || r.origem === o) && (!e || r.estado === e) && (r.nome + ' ' + r.email).toLowerCase().includes(s)).map(r => `<tr class="click" data-u="${r.user_id}"><td><b>${esc(r.nome)}</b><br><span class="muted small">${esc(r.email)}</span></td><td>${esc(r.origem)}</td><td>${dt(r.entrou_em)}</td><td>${pill(r.estado, r.estado === 'activo')}</td></tr>`));
        $$('tr[data-u]', C).forEach(tr => { tr.onclick = () => { const r = rows.find(x => x.user_id === tr.dataset.u); openModal(`<h2>${esc(r.nome)}</h2><p class="muted">${esc(r.email)}. Entrou a ${dt(r.entrou_em)} por ${esc(r.origem)}. ${esc(r.redes || '')}</p><form id="cf">${campos.map(c => campo(c, r)).join('')}<button class="btn" type="submit">Guardar</button></form>`); const f = $('#cf'); f.onsubmit = ev => { ev.preventDefault(); run(async () => { const d = lerForm(f, campos); d.tipo = d.tipo || 'leitor'; await q(sb.from('clubi_membros').update(d).eq('user_id', r.user_id)); closeModal(); toast('Membro actualizado.'); ir('membros'); }); }; }; });
      };
      ['ms', 'mo', 'me'].forEach(i => $('#' + i).addEventListener('input', draw)); draw();
    },
    async entradas() {
      const [ab, cv, ped] = await Promise.all([q(sb.from('clubi_aberturas').select('*').order('criado', { ascending: false })), q(sb.from('clubi_convites').select('*').order('criado', { ascending: false })), q(sb.from('clubi_pedidos').select('*').order('criado', { ascending: false }).limit(100))]);
      const aberta = ab.find(x => x.aberta);
      const meu = cv.find(c => c.nota === 'link-admin' && c.activo);
      C.innerHTML = `<div class="panel"><h3>O meu link (acesso directo)</h3><p style="overflow-wrap:anywhere">${meu ? esc(location.origin + '/clubi/entrar/?convite=' + meu.codigo) : 'Ainda não criaste o teu link.'}</p>${meu ? `<button class="btn" data-copiar="${esc(meu.codigo)}">Copiar</button> ` : ''}<button class="btn ghost" id="mudar">${meu ? 'Mudar link' : 'Criar link'}</button></div><h3>Inscrições</h3>${aberta ? `<div class="panel"><p><b>${esc(aberta.titulo)}</b>: abertas, limite ${aberta.limite}.</p><button class="btn red" id="fechar">Fechar inscrições</button></div>` : '<form class="panel" id="abrir"><label>Nome da abertura<input name="titulo" value="Abertura de vagas" required></label><label>Limite de pessoas<input name="limite" type="number" min="1" max="1000" value="25" required></label><button class="btn">Abrir inscrições</button></form>'}`;
      if (aberta) $('#fechar').onclick = () => run(async () => { await q(sb.from('clubi_aberturas').update({ aberta: false }).eq('id', aberta.id)); toast('Inscrições fechadas.'); ir('entradas'); });
      else $('#abrir').onsubmit = e => { e.preventDefault(); run(async () => { await q(sb.from('clubi_aberturas').insert({ titulo: e.target.titulo.value.trim(), limite: Number(e.target.limite.value) })); toast('Inscrições abertas.'); ir('entradas'); }); };
      $('#mudar').onclick = e => { const b = e.target; if (meu && !b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmar: o link antigo deixa de funcionar'; return; } run(async () => { await q(sb.from('clubi_convites').update({ activo: false }).eq('nota', 'link-admin')); await q(sb.from('clubi_convites').insert({ nota: 'link-admin', max_usos: 100000 })); ir('entradas'); }); };
      const link = c => location.origin + '/clubi/entrar/?convite=' + encodeURIComponent(c);
      C.insertAdjacentHTML('beforeend', `<h3>Convites</h3><form class="panel" id="nc"><label>Para quem (nota)<input name="nota"></label><label>E-mail (opcional: só esse e-mail pode usar)<input name="email" type="email"></label><label>Válido por (dias)<input name="dias" type="number" min="1" value="30" required></label><label>Utilizações<input name="usos" type="number" min="1" value="1" required></label><button class="btn">Criar convite</button></form>
        ${tabela(['Código', 'Nota', 'Usos', 'Validade', ''], cv.map(c => `<tr><td><b>${esc(c.codigo)}</b></td><td>${esc(c.nota || c.email || '')}</td><td>${c.usos} / ${c.max_usos}</td><td>${dt(c.validade)}</td><td><button class="btn ghost" data-copiar="${esc(c.codigo)}">Copiar ligação</button> <button class="btn ghost" data-act="${c.id}" data-on="${c.activo ? '' : '1'}">${c.activo ? 'Desactivar' : 'Activar'}</button></td></tr>`))}
        <h3>Candidatos</h3>${tabela(['Nome', 'Forma', 'Pedido', 'Estado'], ped.map(p => `<tr><td>${esc(p.nome)}<br><span class="muted small">${esc(p.email)}</span></td><td>${esc(p.forma)}</td><td>${dt(p.criado)}</td><td>${pill(p.estado, p.estado === 'concluido')}${p.estado === 'espera' ? ` <button class="btn" data-sim="${p.id}">Autorizar</button> <button class="btn ghost" data-nao="${p.id}">Recusar</button>` : ''}</td></tr>`))}`);
      $$('[data-sim]', C).forEach(b => { b.onclick = () => { b.disabled = true; run(async () => { const s = (await sb.auth.getSession()).data.session; const r = await fetch('/api/clubi/aprovar', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ id: b.dataset.sim }) }).then(x => x.json()); if (!r.ok) throw new Error(r.error); toast('Autorizado. Ligação enviada por e-mail.'); ir('entradas'); }); }; });
      $$('[data-nao]', C).forEach(b => { b.onclick = () => run(async () => { await q(sb.from('clubi_pedidos').update({ estado: 'recusado' }).eq('id', b.dataset.nao)); ir('entradas'); }); });
      $('#nc').onsubmit = e => { e.preventDefault(); const f = e.target; run(async () => { await q(sb.from('clubi_convites').insert({ nota: f.nota.value.trim() || null, email: f.email.value.trim().toLowerCase() || null, validade: new Date(Date.now() + Number(f.dias.value) * 864e5).toISOString(), max_usos: Number(f.usos.value) })); toast('Convite criado.'); ir('entradas'); }); };
      $$('[data-copiar]', C).forEach(b => { b.onclick = () => navigator.clipboard.writeText(link(b.dataset.copiar)).then(() => toast('Ligação copiada.'), () => toast(link(b.dataset.copiar), true)); });
      $$('[data-act]', C).forEach(b => { b.onclick = () => run(async () => { await q(sb.from('clubi_convites').update({ activo: !!b.dataset.on }).eq('id', b.dataset.act)); ir('entradas'); }); });
    },
    async newsletter() {
      const [rows, cs] = await Promise.all([q(sb.from('clubi_posts').select('*').order('publicar_em', { ascending: false })), q(sb.from('clubi_comentarios').select('*').order('criado', { ascending: false }).limit(100))]);
      const den = new Set(((await sb.from('clubi_comentario_reaccoes').select('comentario').eq('tipo', 'denuncia')).data || []).map(x => x.comentario));
      lista(C, { titulo: 'Publicações', botao: 'Nova publicação', tabelaNome: 'clubi_posts', sec: 'newsletter', rows, novo: { assinatura: 'Xirimbimbi', estado: 'rascunho' },
        campos: [['titulo', 'Título', 'text', 'obrigatorio'], ['imagem_url', 'Imagem', 'image'], ['conteudo', 'Texto completo (linha em branco separa parágrafos)', 'area', 14], ['assinatura', 'Assinado por'], ['estado', 'Estado', 'select', [['rascunho', 'Rascunho (ou despublicada)'], ['publicado', 'Publicada']]], ['publicar_em', 'Data de publicação (no futuro = agendada)', 'datetime-local']],
        cab: ['Título', 'Data', 'Estado'], linha: r => [`<b>${esc(r.titulo)}</b>`, dt(r.publicar_em), pill(r.estado !== 'publicado' ? 'rascunho' : new Date(r.publicar_em) > new Date() ? 'agendada' : 'publicada', r.estado === 'publicado')] });
      C.insertAdjacentHTML('beforeend', `<h3>Comentários</h3>${tabela(['Quem', 'Comentário', ''], cs.map(c => `<tr><td>${esc(c.nome)}<br><span class="muted small">${dt(c.criado)}</span></td><td>${esc(c.texto)}${den.has(c.id) ? ' ' + pill('denunciado') : ''}${c.oculto ? ' ' + pill('oculto') : ''}${c.fixado ? ' ' + pill('fixado', 1) : ''}</td><td><button class="btn ghost" data-com="${c.id}" data-k="oculto" data-v="${c.oculto ? '' : 1}">${c.oculto ? 'Mostrar' : 'Ocultar'}</button> <button class="btn ghost" data-com="${c.id}" data-k="fixado" data-v="${c.fixado ? '' : 1}">${c.fixado ? 'Desafixar' : 'Fixar'}</button></td></tr>`))}`);
      $$('[data-com]', C).forEach(b => { b.onclick = () => run(async () => { await q(sb.from('clubi_comentarios').update({ [b.dataset.k]: !!b.dataset.v }).eq('id', b.dataset.com)); ir('newsletter'); }); });
    },
    async votacoes() {
      const [vots, ops] = await Promise.all([q(sb.from('clubi_votacoes').select('*').order('abre_em', { ascending: false })), q(sb.from('clubi_opcoes').select('*').order('ordem'))]);
      const campos = [['tipo', 'Tipo', 'select', [['livro', 'Livro'], ['album', 'Álbum'], ['filme', 'Filme'], ['serie', 'Série']]], ['titulo', 'Título', 'text', 'obrigatorio'], ['descricao', 'Descrição', 'area', 2], ['trimestre', 'Trimestre (ex.: 1.º de 2027)', 'text', 'obrigatorio'], ['abre_em', 'Abre em', 'datetime-local'], ['fecha_em', 'Encerra em', 'datetime-local', 'obrigatorio'], ['estado', 'Estado', 'select', [['rascunho', 'Rascunho'], ['aberta', 'Aberta'], ['encerrada', 'Encerrada']]]];
      const opc = [['titulo', 'Título', 'text', 'obrigatorio'], ['autor', 'Autor, artista ou realizador', 'text', 'obrigatorio'], ['capa_url', 'Capa', 'image'], ['descricao', 'Descrição', 'area', 2], ['ordem', 'Ordem', 'number']];
      C.innerHTML = '<div class="bar"><button class="btn" id="nv">Nova votação</button></div>';
      $('#nv').onclick = () => ficha('Nova votação', 'clubi_votacoes', campos, { estado: 'rascunho' }, () => ir('votacoes'));
      for (const v of vots) {
        const res = await q(sb.rpc('clubi_resultados', { p_votacao: v.id })), n = id => Number(res.find(r => r.opcao_id === id)?.votos || 0), minhas = ops.filter(o => o.votacao_id === v.id);
        C.insertAdjacentHTML('beforeend', `<div class="panel"><h3>${{ livro: 'Livro', album: 'Álbum', filme: 'Filme', serie: 'Série' }[v.tipo]}: ${esc(v.titulo)} ${pill(v.estado, v.estado === 'aberta')}</h3><p class="muted small">${esc(v.trimestre)}. ${dt(v.abre_em)} a ${dt(v.fecha_em)}.${v.resultado_publicado ? ' Resultado publicado.' : ''}</p>
          ${tabela(['Opção', 'Votos', 'Vencedor'], minhas.map(o => `<tr class="click" data-op="${o.id}"><td><b>${esc(o.titulo)}</b>, ${esc(o.autor)}</td><td>${n(o.id)}</td><td><input type="radio" name="w${v.id}" value="${o.id}" aria-label="Vencedor" ${(v.vencedor_id ? v.vencedor_id === o.id : n(o.id) > 0 && n(o.id) === Math.max(...minhas.map(x => n(x.id)))) ? 'checked' : ''}></td></tr>`))}
          <div class="row"><button class="btn ghost" data-ed="${v.id}">Editar</button><button class="btn ghost" data-mais="${v.id}">Adicionar opção</button><button class="btn" data-pub="${v.id}">Encerrar e publicar vencedor</button></div></div>`);
      }
      $$('[data-ed]', C).forEach(b => { b.onclick = () => ficha('Editar votação', 'clubi_votacoes', campos, vots.find(v => v.id === b.dataset.ed), () => ir('votacoes')); });
      // votacao_id não é um campo do formulário: junta-se ao guardar.
      const opcao = (r, votacao) => { ficha(r.id ? 'Editar opção' : 'Nova opção', 'clubi_opcoes', opc, r, () => ir('votacoes')); if (!r.id) { const f = $('#cf'); bindImgFields(f); f.onsubmit = e => { e.preventDefault(); run(async () => { const d = lerForm(f, opc); d.ordem = d.ordem || 0; await q(sb.from('clubi_opcoes').insert({ ...d, votacao_id: votacao })); closeModal(); ir('votacoes'); }); }; } };
      $$('[data-mais]', C).forEach(b => { b.onclick = () => opcao({}, b.dataset.mais); });
      $$('tr[data-op]', C).forEach(tr => { tr.onclick = e => { if (e.target.matches('input')) return; opcao(ops.find(o => o.id === tr.dataset.op)); }; });
      $$('[data-pub]', C).forEach(b => { b.onclick = () => { const w = $(`[name="w${b.dataset.pub}"]:checked`, C); if (!w) return toast('Escolhe o vencedor na tabela.', true); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmar publicação'; return; } run(async () => { await q(sb.from('clubi_votacoes').update({ estado: 'encerrada', resultado_publicado: true, vencedor_id: w.value }).eq('id', b.dataset.pub)); toast('Resultado publicado.'); ir('votacoes'); }); }; });
    },
    async calendario() {
      const [rows, pres, mem] = await Promise.all([q(sb.from('clubi_eventos').select('*').order('inicio', { ascending: false })), q(sb.from('clubi_presencas').select('*')), q(sb.from('clubi_membros').select('user_id,nome'))]);
      lista(C, { titulo: 'Encontros e eventos', botao: 'Agendar encontro', tabelaNome: 'clubi_eventos', sec: 'calendario', rows, novo: { tipo: 'encontro', fuso: 'Africa/Luanda', estado: 'rascunho', modalidade: 'presencial' },
        campos: [['tipo', 'Tipo', 'select', [['encontro', 'Encontro'], ['cultural', 'Evento cultural'], ['trimestre', 'Início ou fim de trimestre'], ['newsletter', 'Newsletter prevista'], ['lancamento', 'Lançamento']]], ['titulo', 'Título', 'text', 'obrigatorio'], ['descricao', 'Descrição', 'area'], ['inicio', 'Data e hora (na tua hora local)', 'datetime-local', 'obrigatorio'], ['fuso', 'Fuso em que se mostra', 'select', [['Africa/Luanda', 'Luanda'], ['Europe/Lisbon', 'Lisboa'], ['America/Sao_Paulo', 'São Paulo'], ['Africa/Maputo', 'Maputo'], ['UTC', 'UTC']]], ['modalidade', 'Modalidade', 'select', [['presencial', 'Presencial'], ['online', 'Online'], ['hibrido', 'Presencial e online']]], ['localizacao', 'Localização'], ['link_online', 'Ligação online', 'url'], ['imagem_url', 'Imagem', 'image'], ['info', 'Informações adicionais', 'area', 3], ['estado', 'Estado', 'select', [['rascunho', 'Rascunho'], ['publicado', 'Publicado'], ['cancelado', 'Cancelado']]]],
        cab: ['Título', 'Quando', 'Estado', 'Presenças'], linha: r => [`<b>${esc(r.titulo)}</b><br><span class="muted small">${esc(r.tipo)}, ${esc(r.modalidade)}</span>`, dt(r.inicio), pill(r.estado, r.estado === 'publicado'), String(pres.filter(p => p.evento_id === r.id && p.estado === 'confirmada').length)] });
      const pub = rows.filter(r => r.estado === 'publicado' && r.tipo === 'encontro');
      if (!pub.length) return;
      const op = pub.map(r => `<option value="${r.id}">${esc(r.titulo)}, ${dt(r.inicio)}</option>`).join('');
      C.insertAdjacentHTML('beforeend', `<h3>Lista de presenças</h3><div class="panel"><select id="pe" aria-label="Encontro">${op}</select><ol id="pl"></ol></div>
        <h3>Avisar os membros</h3><form class="panel" id="av"><label>Encontro<select name="evento">${op}</select></label><label>Para<select name="grupo"><option value="todos">Todos os membros activos</option><option value="angola">Só em Angola</option><option value="leitor">Leitores</option><option value="escritor">Escritores</option><option value="youtube">Membros do YouTube</option></select></label><button class="btn">Enviar notificação e e-mail</button><p class="hint" id="avm"></p></form>`);
      const presencas = () => { const l = pres.filter(p => p.evento_id === $('#pe').value && p.estado === 'confirmada'); $('#pl').innerHTML = l.map(p => `<li>${esc(mem.find(m => m.user_id === p.user_id)?.nome || 'Membro')}</li>`).join('') || '<li class="muted">Ainda ninguém confirmou.</li>'; };
      $('#pe').onchange = presencas; presencas();
      $('#av').onsubmit = e => { e.preventDefault(); const f = e.target, b = f.querySelector('button'), m = $('#avm'); b.disabled = true; run(async () => {
        let total = 0;
        try { for (let i = 0; i < 40; i++) {
          const s = (await sb.auth.getSession()).data.session;
          const r = await fetch('/api/clubi/avisar', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ evento_id: f.evento.value, grupo: f.grupo.value }) }).then(x => x.json());
          if (!r.ok) throw new Error(r.error);
          total += r.enviados; m.textContent = `${r.avisos} avisados no site, ${total} e-mails enviados agora${r.falhas ? `, ${r.falhas} falharam (volta a enviar mais tarde)` : ''}${r.sem_email ? '. O e-mail não está configurado' : ''}.`;
          if (!r.restantes) break;
        } } finally { b.disabled = false; }
      }); };
    },
    async lancamentos() {
      const rows = await q(sb.from('clubi_lancamentos').select('*').order('data', { ascending: false }));
      const est = [['em_preparacao', 'Em preparação'], ['em_breve', 'Em breve'], ['disponivel', 'Disponível'], ['lancado', 'Lançado']];
      lista(C, { titulo: 'Lançamentos', botao: 'Novo lançamento', tabelaNome: 'clubi_lancamentos', sec: 'lancamentos', rows, novo: { acesso: 'clubi', estado: 'em_preparacao' },
        campos: [['capa_url', 'Capa', 'image'], ['titulo', 'Título', 'text', 'obrigatorio'], ['autor', 'Autor'], ['editora', 'Editora'], ['descricao', 'Descrição', 'area'], ['estado', 'Estado', 'select', est], ['data', 'Data', 'date'], ['link', 'Ligação', 'url'], ['venda_angola', 'Mostrar "Comprar em Angola" (só o livro Judas Tem Depressão)', 'check'], ['acesso', 'Quem vê', 'select', ACESSO], ['destaque', 'Em destaque', 'check'], ['publicado', 'Publicado', 'check']],
        cab: ['Título', 'Estado', 'Quem vê', ''], linha: r => [`<b>${esc(r.titulo)}</b>`, nomeDe(est, r.estado), nomeDe(ACESSO, r.acesso), pill(r.publicado ? 'publicado' : 'rascunho', r.publicado)] });
    },
    async podcast() {
      const rows = await q(sb.from('clubi_episodios').select('*').order('data', { ascending: false }));
      lista(C, { titulo: 'Episódios', botao: 'Novo episódio', tabelaNome: 'clubi_episodios', sec: 'podcast', rows, novo: { acesso: 'clubi', numero: (Math.max(0, ...rows.map(r => r.numero || 0)) + 1) },
        campos: [['numero', 'Número', 'number'], ['titulo', 'Título', 'text', 'obrigatorio'], ['descricao', 'Descrição', 'area'], ['capa_url', 'Capa', 'image'], ['data', 'Data', 'date'], ['duracao', 'Duração (ex.: 42 min)'], ['audio_url', 'Ou cola a ligação (Spotify, YouTube, SoundCloud)', 'audio'], ['acesso', 'Quem ouve', 'select', ACESSO], ['publicado', 'Publicado', 'check']],
        cab: ['N.º', 'Título', 'Quem ouve', ''], linha: r => [String(r.numero ?? ''), `<b>${esc(r.titulo)}</b>`, nomeDe(ACESSO, r.acesso), pill(r.publicado ? 'publicado' : 'rascunho', r.publicado)] });
    },
    async youtube() {
      const [yt, mem, xs, hist] = await Promise.all([q(sb.from('clubi_youtube').select('*').order('actualizado', { ascending: false })), q(sb.from('clubi_membros').select('user_id,nome,email')), q(sb.from('clubi_exclusivos').select('*').order('data', { ascending: false })), q(sb.from('clubi_historico').select('*').eq('accao', 'clubi_youtube').order('criado', { ascending: false }).limit(30))]);
      const quem = id => mem.find(m => m.user_id === id) || {};
      const EST = ['por_validar', 'activo', 'pendente', 'expirado', 'suspenso', 'cancelado'].map(x => [x, x.replace('_', ' ')]);
      const campos = [['canal', 'Canal', 'text', 'obrigatorio'], ['nivel', 'Nível de adesão'], ['estado', 'Estado', 'select', EST], ['valido_ate', 'Válido até (próxima confirmação)', 'date'], ['nota', 'Como foi validado', 'area', 3]];
      C.innerHTML = `<div class="panel note">Validação assistida: confirma o canal na lista de membros do YouTube Studio. Uma captura de ecrã, sozinha, não chega.</div><h3>Elegibilidade</h3>${tabela(['Membro', 'Canal', 'Estado', 'Válido até'], yt.map(y => `<tr class="click" data-y="${y.user_id}"><td>${esc(quem(y.user_id).nome)}<br><span class="muted small">${esc(quem(y.user_id).email)}</span></td><td>${esc(y.canal)}</td><td>${pill(y.estado.replace('_', ' '), y.estado === 'activo')}</td><td>${esc(y.valido_ate || '')}</td></tr>`))}`;
      $$('tr[data-y]', C).forEach(tr => { tr.onclick = () => { const r = yt.find(x => x.user_id === tr.dataset.y); openModal(`<h2>${esc(quem(r.user_id).nome)}</h2><form id="cf">${campos.map(c => campo(c, r)).join('')}<button class="btn" type="submit">Registar validação</button></form>`); const f = $('#cf'); f.onsubmit = e => { e.preventDefault(); run(async () => { await q(sb.from('clubi_youtube').update({ ...lerForm(f, campos), actualizado: new Date().toISOString() }).eq('user_id', r.user_id)); closeModal(); toast('Validação registada.'); ir('youtube'); }); }; }; });
      lista(C, { titulo: 'Conteúdos exclusivos', botao: 'Novo conteúdo', tabelaNome: 'clubi_exclusivos', sec: 'youtube', rows: xs, novo: { acesso: 'youtube', tipo: 'bastidores' },
        campos: [['tipo', 'Tipo', 'select', [['bastidores', 'Bastidores'], ['video', 'Vídeo'], ['short', 'Short'], ['publicacao', 'Publicação'], ['antecipado', 'Acesso antecipado']]], ['titulo', 'Título', 'text', 'obrigatorio'], ['texto', 'Texto', 'area', 8], ['capa_url', 'Imagem', 'image'], ['link', 'Ligação (de preferência vídeo só para membros no YouTube)', 'url'], ['data', 'Data', 'date'], ['acesso', 'Quem vê', 'select', ACESSO], ['publicado', 'Publicado', 'check']],
        cab: ['Título', 'Tipo', 'Quem vê', ''], linha: r => [`<b>${esc(r.titulo)}</b>`, esc(r.tipo), nomeDe(ACESSO, r.acesso), pill(r.publicado ? 'publicado' : 'rascunho', r.publicado)] });
      C.insertAdjacentHTML('beforeend', `<h3>Histórico de validações</h3>${tabela(['Membro', 'Estado', 'Quando'], hist.map(h => `<tr><td>${esc(quem(h.user_id).nome)}</td><td>${esc(h.detalhe)}</td><td>${dt(h.criado)}</td></tr>`))}<p class="muted small">Os benefícios anunciados editam-se em Configurações.</p>`);
    },
    async apoios() {
      const [rows, mem] = await Promise.all([q(sb.from('clubi_apoios').select('*').order('criado', { ascending: false })), q(sb.from('clubi_membros').select('user_id,nome'))]);
      const campos = [['estado', 'Estado', 'select', [['pendente', 'Pendente'], ['confirmado', 'Confirmado'], ['falhado', 'Falhado']]], ['transaccao', 'Identificador da transacção']];
      C.innerHTML = `<div class="panel note">Confirma só depois de veres o dinheiro na conta ou na gateway. O apoio não muda permissões.</div>${tabela(['Quem', 'Valor', 'País', 'Método', 'Data', 'Estado'], rows.map(r => `<tr class="click" data-a="${r.id}"><td>${esc(mem.find(m => m.user_id === r.user_id)?.nome || '')}</td><td>${esc(r.valor)} ${esc(r.moeda)}</td><td>${esc(r.pais)}</td><td>${esc(r.metodo)}</td><td>${dt(r.criado)}</td><td>${pill(r.estado, r.estado === 'confirmado')}</td></tr>`))}`;
      $$('tr[data-a]', C).forEach(tr => { tr.onclick = () => { const r = rows.find(x => x.id === tr.dataset.a); openModal(`<h2>${esc(r.valor)} ${esc(r.moeda)}</h2><form id="cf">${campos.map(c => campo(c, r)).join('')}<button class="btn">Guardar</button></form>`); const f = $('#cf'); f.onsubmit = e => { e.preventDefault(); const d = lerForm(f, campos); if (d.estado === 'confirmado' && !d.transaccao) return toast('Escreve o identificador da transacção.', true); run(async () => { await q(sb.from('clubi_apoios').update(d).eq('id', r.id)); closeModal(); toast('Apoio actualizado.'); ir('apoios'); }); }; }; });
    },
    async capas() {
      const r = (await q(sb.from('clubi_config').select('*')))[0];
      C.innerHTML = `<div class="panel"><p class="muted">Aparecem na página do CLUBI e na área de membros. Ficam guardadas ao carregar.</p>${[['capa_livro', 'Livro'], ['capa_album', 'Álbum'], ['capa_filme', 'Filme'], ['capa_serie', 'Série']].map(([n, l]) => imgField(n, l, r[n] ?? '', 'clubi')).join('')}</div>`;
      bindImgFields(C, async (inp, msg) => {
        const g = await sb.from('clubi_config').update({ [inp.name]: inp.value.trim() || null }).eq('id', 1).select('id');
        const bom = !g.error && g.data?.length;
        msg.className = 'hint imgf-msg' + (bom ? '' : ' danger');
        msg.textContent = bom ? (inp.value ? 'Capa guardada.' : 'Capa retirada.') : 'Não ficou guardada: ' + (g.error?.message || 'sem permissão') + '. Confirma que correste o fase-37.';
      });
    },
    async config() {
      const r = (await q(sb.from('clubi_config').select('*')))[0];
      const campos = [['card_url', 'Imagem do cartão do CLUBI (página inicial e topo da página do clube; vertical, 4:5)', 'image'], ['logo_url', 'Logótipo do CLUBI', 'image'], ['regras', 'Regras (uma por linha)', 'area', 9], ['podcast_nome', 'Nome do podcast'], ['newsletter_nome', 'Nome da newsletter'], ['fundo_url', 'Textura do topo (vazio = a tua estampa)', 'image'], ['yt_link', 'Ligação da área de membros do YouTube', 'url'], ['yt_beneficios', 'Benefícios do YouTube (um por linha)', 'area', 7], ['yt_tolerancia', 'Dias de tolerância depois de a adesão terminar', 'number'], ['apoio_activo', 'Aceitar contribuições (liga só com os pagamentos prontos)', 'check'], ['apoio_ao', 'Angola: instruções', 'area', 3], ['apoio_ao_link', 'Angola: ligação de pagamento', 'url'], ['apoio_int', 'Fora de Angola: instruções', 'area', 3], ['apoio_int_link', 'Fora de Angola: ligação da gateway', 'url'], ['apoio_moedas', 'Moedas (separadas por vírgulas)'], ['apoio_minimo', 'Valor mínimo exigido pela gateway', 'number']];
      C.innerHTML = `<form class="panel" id="cfg">${campos.map(c => campo(c, r)).join('')}<button class="btn">Guardar</button></form>`;
      const f = $('#cfg'); bindImgFields(f);
      f.onsubmit = e => { e.preventDefault(); run(async () => { const d = lerForm(f, campos); ['regras', 'podcast_nome', 'newsletter_nome', 'apoio_moedas'].forEach(k => { if (!d[k]) delete d[k]; }); d.yt_tolerancia = d.yt_tolerancia ?? 7; d.apoio_minimo = d.apoio_minimo ?? 0; await q(sb.from('clubi_config').update(d).eq('id', 1)); toast('Configurações guardadas.'); }); };
    }
  };
  await (V[seccao] || V.geral)();
};
