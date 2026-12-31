/* Leitores (Pessoas) e Amazon (Produtos). Usa contactos, encomendas, interacções, agenda e playbook que já existem. */
window.Leitores = async function (A, modo = 'leitores') {
  const { sb, $, $$, esc, q, run, toast, openModal, closeModal } = A;
  const V = $('#view'), dt = s => s ? new Date(s).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const falta = () => { V.innerHTML = '<div class="panel warn">Falta correr database/fase-77-amazon-leitores.sql no Supabase.</div>'; };
  const tabela = (cab, l) => l.length ? `<div class="wrap-x"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${l.join('')}</tbody></table></div>` : '<p class="muted">Ainda não há nada aqui.</p>';
  const voltar = () => run(() => window.Leitores(A, modo));
  const soft = async p => (await p).data || [];
  const cl = await sb.from('amazon_cliques').select('*').order('criado', { ascending: false }).limit(2000);

  if (modo === 'amazon') {
    if (cl.error) return falta();
    const livros = await q(sb.from('amazon_livros').select('*').order('titulo'));
    const est = { clicou: 'Clicou', enviado: 'E-mail enviado', confirmou: 'Confirmada pelo leitor', nao_comprou: 'Ainda não comprou', cancelou: 'Sem comunicações' };
    V.innerHTML = `<h2>Amazon</h2>${livros.map(l => { const c = cl.data.filter(x => x.livro === l.livro), n = f => c.filter(f).length;
      return `<div class="cards">${[[c.length, 'Cliques'], [new Set(c.map(x => x.email).filter(Boolean)).size, 'E-mails recolhidos'], [n(x => x.estado === 'confirmou'), 'Compras declaradas'], [c.filter(x => x.estado === 'confirmou').reduce((s, x) => s + (x.quantidade || 0), 0), 'Unidades declaradas'], [n(x => x.estado === 'nao_comprou'), 'Ainda não']].map(([v, t]) => `<div class="card"><b>${v}</b><span>${t}</span></div>`).join('')}</div>
      <details class="panel"><summary>${esc(l.titulo)}: configurar</summary><form data-l="${esc(l.livro)}">
        <label>Link do livro físico na Amazon<input name="link_fisico" type="url" value="${esc(l.link_fisico)}"></label><label>Link Kindle<input name="link_kindle" type="url" value="${esc(l.link_kindle)}"></label><label>ASIN<input name="asin" value="${esc(l.asin)}"></label><label>Marketplace<input name="marketplace" value="${esc(l.marketplace)}" placeholder="amazon.com"></label>
        <label class="chk"><input type="checkbox" name="recolher" ${l.recolher ? 'checked' : ''}> Pedir e-mail antes de abrir a Amazon</label><label class="chk"><input type="checkbox" name="acompanhar" ${l.acompanhar ? 'checked' : ''}> Enviar acompanhamento 1 hora depois</label>
        <label>Assunto<input name="assunto" required value="${esc(l.assunto)}"></label><label>Mensagem ([Livro] é substituído)<textarea name="texto" rows="10" required>${esc(l.texto)}</textarea></label><label>E-mail para me avisar de confirmações<input name="avisar_email" type="email" value="${esc(l.avisar_email)}"></label>
        <button class="btn">Guardar</button></form></details>`; }).join('')}
      <p><button class="btn ghost" id="novo-livro">Adicionar livro</button></p>
      <p class="muted small">A Amazon KDP não entrega dados de compradores. "Declarada" quer dizer que foi o leitor que disse.</p>
      <h3>Cliques recentes</h3>${tabela(['Quando', 'E-mail', 'Estado', ''], cl.data.slice(0, 100).map(c => `<tr><td>${dt(c.criado)}</td><td>${esc(c.email || 'Pulou')}</td><td><span class="pill ${c.estado === 'confirmou' ? 'active' : 'pendente'}">${est[c.estado]}</span>${c.erro ? `<br><span class="muted small">${esc(c.erro)}</span>` : ''}</td><td>${c.email && c.consentimento_em && c.estado !== 'confirmou' && c.estado !== 'cancelou' ? `<button class="btn ghost" data-re="${c.id}">${c.enviado_em ? 'Reenviar' : 'Enviar agora'}</button>` : ''}</td></tr>`))}`;
    $$('form[data-l]', V).forEach(f => { f.onsubmit = e => { e.preventDefault(); run(async () => { const d = Object.fromEntries(new FormData(f)); Object.keys(d).forEach(k => { d[k] = d[k].trim() || null; }); d.recolher = f.elements.recolher.checked; d.acompanhar = f.elements.acompanhar.checked; await q(sb.from('amazon_livros').update(d).eq('livro', f.dataset.l)); toast('Guardado.'); voltar(); }); }; });
    $('#novo-livro').onclick = () => { openModal('<h2>Adicionar livro</h2><form id="nl"><label>Título<input name="titulo" required></label><button class="btn">Criar</button></form>'); $('#nl').onsubmit = e => { e.preventDefault(); run(async () => { const titulo = e.target.elements.titulo.value.trim(), livro = titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); await q(sb.from('amazon_livros').insert({ livro, titulo })); closeModal(); voltar(); }); }; };
    $$('[data-re]', V).forEach(b => { b.onclick = () => run(async () => { await q(sb.from('amazon_cliques').update({ estado: 'clicou', enviado_em: null, enviar_em: new Date().toISOString(), tentativas: 0, erro: null }).eq('id', b.dataset.re)); toast('Segue no próximo minuto.'); voltar(); }); });
    return;
  }

  const [contactos, encomendas, membros, historico, playbook] = await Promise.all([
    q(sb.from('contacts').select('*').order('created_at', { ascending: false }).limit(2000)),
    soft(sb.from('orders').select('*,products(name,kind)').order('created_at', { ascending: false }).limit(2000)),
    soft(sb.from('clubi_membros').select('email,estado,entrou_em')),
    soft(sb.from('interactions').select('*').order('created_at', { ascending: false }).limit(2000)),
    soft(sb.from('playbook').select('*').eq('active', true).neq('category', 'Grupos WhatsApp').order('sort'))]);
  const cliques = cl.data || [], pago = o => /^(pago|confirmad)/.test(o.payment_status || '');
  const leitores = contactos.map(c => {
    const mail = (c.email || '').toLowerCase(), o = encomendas.filter(x => x.contact_id === c.id && x.products?.kind === 'book'), a = mail ? cliques.filter(x => (x.email || '').toLowerCase() === mail) : [], m = membros.find(x => mail && x.email.toLowerCase() === mail);
    if (!o.length && !a.length && c.origin !== 'amazon') return null;
    const h = historico.filter(x => x.contact_id === c.id), declarada = a.find(x => x.estado === 'confirmou');
    const estado = a.some(x => x.estado === 'cancelou') ? 'Não quer comunicações' : m?.estado === 'activo' ? 'Membro do CLUBI' : o.some(pago) ? 'Compra confirmada (pagamento)' : declarada ? 'Compra confirmada pelo leitor' : h.some(x => x.direction === 'saida') ? 'Em acompanhamento' : (o.length || a.length) ? 'Compra por confirmar' : 'Contacto recolhido';
    const origem = [...new Set([o.length ? 'Angola' : '', a.length || c.origin === 'amazon' ? 'Amazon' : ''].filter(Boolean))].join(' e ') || c.origin;
    const livro = o[0]?.products?.name || (a[0] && 'Judas Tem Depressão') || '';
    return { ...c, o, a, h, m, estado, origem, livro, unidades: o.reduce((s, x) => s + x.quantity, 0) + (declarada?.quantidade || 0) };
  }).filter(Boolean);
  const sel = new Set(), estados = [...new Set(leitores.map(l => l.estado))];
  V.innerHTML = `<h2>Leitores e Clientes</h2>${cl.error ? '<div class="panel warn">Os dados da Amazon aparecem depois de correres o fase-77.</div>' : ''}
    <div class="bar"><input id="lq" type="search" placeholder="Nome, e-mail ou telefone" aria-label="Pesquisar"><select id="le" aria-label="Estado"><option value="">Todos os estados</option>${estados.map(e => `<option>${esc(e)}</option>`).join('')}</select><button class="btn ghost" id="todos" type="button">Seleccionar todos</button><button class="btn" id="fila" type="button" disabled>Mensagem no WhatsApp</button></div><div id="ll"></div>`;
  let visiveis = [];
  const contar = () => { $('#fila').disabled = !sel.size; $('#fila').textContent = 'Mensagem no WhatsApp' + (sel.size ? ` (${sel.size})` : ''); };
  const desenhar = () => {
    const t = $('#lq').value.toLowerCase(), e = $('#le').value;
    visiveis = leitores.filter(l => (!e || l.estado === e) && [l.name, l.email, l.phone].join(' ').toLowerCase().includes(t));
    $('#ll').innerHTML = tabela(['', 'Leitor', 'Livro e origem', 'Estado'], visiveis.map(l => `<tr class="click" data-id="${l.id}"><td><input type="checkbox" data-sel="${l.id}" aria-label="Seleccionar ${esc(l.name || l.email)}" ${sel.has(l.id) ? 'checked' : ''}></td><td><b>${esc(l.name || l.email || l.phone)}</b><br><span class="muted small">${esc(l.phone || l.email || '')}</span></td><td>${esc(l.livro)}<br><span class="muted small">${esc(l.origem)}${l.unidades ? ' · ' + l.unidades + ' un.' : ''}</span></td><td><span class="pill ${/Membro|confirmada/.test(l.estado) ? 'active' : 'pendente'}">${esc(l.estado)}</span></td></tr>`));
    $$('#ll [data-sel]').forEach(i => { i.onclick = ev => ev.stopPropagation(); i.onchange = () => { i.checked ? sel.add(i.dataset.sel) : sel.delete(i.dataset.sel); contar(); }; });
    $$('#ll tr[data-id]').forEach(tr => { tr.onclick = () => ficha(leitores.find(l => l.id === tr.dataset.id)); });
  };
  const preencher = (txt, l, link = location.origin + '/clubi/entrar/') => txt.replaceAll('[Nome]', (l.name || '').trim().split(/\s+/)[0] || '').replace(/ de \[Livro\]/g, l.livro ? ' de ' + l.livro : ' do livro').replaceAll('[Livro]', l.livro || 'o livro').replaceAll('[Data]', new Date().toLocaleDateString('pt-PT')).replaceAll('[Link do Clube]', link);
  const registar = async (l, canal, body) => { await q(sb.from('interactions').insert({ contact_id: l.id, channel: canal, direction: canal === 'nota' ? 'nota' : 'saida', body: body.slice(0, 4000) })); await q(sb.from('contacts').update({ last_contact_at: new Date().toISOString() }).eq('id', l.id)); };

  async function ficha(l) {
    const eventos = [[l.created_at, 'Contacto registado'], ...l.o.map(o => [o.created_at, `Encomenda ${o.ref}: ${o.quantity} un., ${o.payment_status}`]), ...l.a.flatMap(a => [[a.criado, 'Clique na Amazon'], a.enviado_em && [a.enviado_em, 'E-mail de acompanhamento enviado'], a.respondido_em && [a.respondido_em, a.estado === 'confirmou' ? `Compra confirmada pelo leitor (${a.quantidade} un.)` : 'Respondeu que ainda não comprou']].filter(Boolean)), ...l.h.map(h => [h.created_at, h.body]), l.m && [l.m.entrou_em, 'Entrou no CLUBI']].filter(Boolean).sort((x, y) => String(x[0]).localeCompare(String(y[0])));
    const vagas = l.m ? null : (await sb.rpc('clubi_publico')).data?.vagas;
    openModal(`<h2>${esc(l.name || l.email)}</h2><p class="muted">${[l.email, l.phone, l.origem].filter(Boolean).map(esc).join(' · ')}</p><p><span class="pill">${esc(l.estado)}</span> ${l.consent_marketing ? '<span class="pill active">Aceita novidades</span>' : '<span class="pill pendente">Sem consentimento para novidades</span>'}</p>
      <form id="ag"><label>Lembrar-me de contactar em<input type="datetime-local" name="quando" required></label><label>Para quê<input name="assunto" required maxlength="120"></label><button class="btn ghost">Agendar</button></form>
      <form id="res"><label>Resultado do contacto<input name="nota" required maxlength="500"></label><button class="btn ghost">Registar</button></form>
      ${l.m ? '' : vagas ? `<p><button class="btn" id="conv">Convidar para o CLUBI (${vagas.restam} vagas)</button></p><div id="conv-r"></div>` : '<p class="muted">Sem vagas abertas no CLUBI: convite indisponível.</p>'}
      <h3>Percurso</h3>${tabela(['Quando', 'O que aconteceu'], eventos.map(([d, t]) => `<tr><td>${dt(d)}</td><td>${esc(t)}</td></tr>`))}`);
    $('#ag').onsubmit = e => { e.preventDefault(); run(async () => { const f = e.target.elements, ini = new Date(f.quando.value); await q(sb.from('agendamentos').insert({ nome: l.name || l.email, contacto: l.phone || l.email, assunto: f.assunto.value.trim(), inicio: ini.toISOString(), fim: new Date(+ini + 18e5).toISOString(), natureza: 'tarefa', lembrete_min: 0 })); toast('Fica na agenda, com lembrete.'); e.target.reset(); }); };
    $('#res').onsubmit = e => { e.preventDefault(); run(async () => { await registar(l, 'nota', e.target.elements.nota.value.trim()); closeModal(); toast('Registado.'); voltar(); }); };
    const c = $('#conv'); if (c) c.onclick = () => run(async () => {
      c.disabled = true;
      const r = await q(sb.from('clubi_convites').insert({ nota: 'leitor', email: l.email?.toLowerCase() || null, validade: new Date(Date.now() + 14 * 864e5).toISOString() }).select().single());
      const link = `${location.origin}/clubi/entrar/?convite=${r.codigo}`, m = `Olá, ${preencher('[Nome]', l)}. Convido-te para o CLUBI: conversas sobre livros, debates, partilha de referências e actividades entre leitores e criadores. A entrada por este convite é gratuita: ${link}`;
      const wa = l.phone ? window.XiriLigacaoWA(l.phone, m) : '';
      $('#conv-r').innerHTML = `<p style="overflow-wrap:anywhere">${esc(link)}</p><div class="row">${wa ? `<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Enviar no WhatsApp</a>` : ''}${l.email ? `<a class="btn ghost" href="mailto:${esc(l.email)}?subject=${encodeURIComponent('Convite para o CLUBI')}&body=${encodeURIComponent(m)}">Enviar por e-mail</a>` : ''}</div>`;
      await registar(l, 'nota', 'Convite para o CLUBI criado');
    });
  }

  function fila() {
    const alvo = leitores.filter(l => sel.has(l.id)), com = alvo.filter(l => l.phone && window.XiriNumero(l.phone) && l.estado !== 'Não quer comunicações'), sem = alvo.length - com.length;
    openModal(`<h2>Mensagem a ${com.length} ${com.length === 1 ? 'leitor' : 'leitores'}</h2>${sem ? `<p class="muted">${sem} ficam de fora: sem número ou pediram para não receber.</p>` : ''}
      <label>Do playbook<select id="pl"><option value="">Escrever nova</option>${playbook.map((p, i) => `<option value="${i}">${esc(p.title)}</option>`).join('')}</select></label><label>Mensagem<textarea id="txt" rows="5" placeholder="Olá, [Nome]!"></textarea></label><p class="muted small">Variáveis: [Nome] [Livro] [Data] [Link do Clube]</p><div id="pre" class="panel note" hidden></div>
      <p class="muted small">O WhatsApp abre com a mensagem pronta. Cada envio é feito por ti, lá dentro.</p><button class="btn" id="prep" ${com.length ? '' : 'disabled'}>Preparar fila</button><div id="fl"></div>`);
    const txt = $('#txt'), pre = () => { $('#pre').hidden = !txt.value || !com.length; $('#pre').textContent = txt.value && com.length ? preencher(txt.value, com[0]) : ''; };
    txt.oninput = pre; $('#pl').onchange = e => { if (e.target.value !== '') { txt.value = playbook[e.target.value].body; pre(); } };
    $('#prep').onclick = () => {
      if (!txt.value.trim()) return txt.focus();
      const modelo = txt.value;
      $('#fl').innerHTML = com.map((l, i) => `<div class="panel" data-i="${i}"><b>${esc(l.name || l.phone)}</b><p class="small" style="white-space:pre-wrap">${esc(preencher(modelo, l))}</p><div class="row"><a class="btn" href="${esc(window.XiriLigacaoWA(l.phone, preencher(modelo, l)))}" target="_blank" rel="noopener">Abrir conversa</a><button class="btn ghost" type="button" data-ok="${i}">Marcar como enviada</button></div></div>`).join('');
      $$('#fl [data-ok]').forEach(b => { b.onclick = () => run(async () => { b.disabled = true; const l = com[b.dataset.ok]; await registar(l, 'whatsapp', preencher(modelo, l)); b.textContent = 'Enviada ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }); }); });
    };
  }
  $('#lq').oninput = desenhar; $('#le').onchange = desenhar;
  $('#todos').onclick = () => { const todos = visiveis.every(l => sel.has(l.id)); visiveis.forEach(l => { todos ? sel.delete(l.id) : sel.add(l.id); }); desenhar(); contar(); };
  $('#fila').onclick = fila;
  desenhar();
};
