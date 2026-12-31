/* Hoje: o que exige atenção (tarefas, pedidos, acessos) e a mensagem para grupos no WhatsApp. */
window.Hoje = async function (A, per) {
  const { sb, $, $$, esc, q, run, toast, openModal, closeModal, go } = A;
  const lugar = $('#hj-extra'); if (!lugar) return;
  const soft = async p => { try { return (await p).data || []; } catch { return []; } };
  const dt = s => new Date(s).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' });
  const ini = new Date(); ini.setHours(0, 0, 0, 0);
  const fim = new Date(+ini + ({ semana: 7, mes: 31, ano: 365 }[per] || 1) * 864e5);
  const agora = new Date().toISOString(), de = ini.toISOString(), ate = fim.toISOString();
  const [tarefas, encontros, apoio, pedidos, falhas] = await Promise.all([
    soft(sb.from('agendamentos').select('*').eq('natureza', 'tarefa').eq('feito', false).neq('estado', 'cancelado').lt('inicio', ate).order('inicio').limit(100)),
    soft(sb.from('clubi_eventos').select('titulo,inicio').eq('estado', 'publicado').gte('inicio', de).lt('inicio', ate).order('inicio')),
    soft(sb.from('journey_support_requests').select('id,subject,email,area').eq('status', 'novo').limit(50)),
    soft(sb.from('clubi_pedidos').select('email').eq('estado', 'espera').limit(50)),
    soft(sb.from('orders').select('ref,payment_status,contact_id').in('payment_status', ['falhado', 'reembolsado', 'devolvido']).gte('updated_at', new Date(Date.now() - 30 * 864e5).toISOString()).limit(50))
  ]);
  if (!lugar.isConnected) return;
  const atrasadas = tarefas.filter(t => t.inicio < agora), proximas = tarefas.filter(t => t.inicio >= agora);
  const linha = t => `<div class="hj-linha"><button type="button" data-t="${esc(t.id)}"><b>${esc(t.assunto || t.nome)}</b><small>${esc(t.nome || '')} · ${dt(t.inicio)}</small></button><button type="button" class="btn ghost" data-t="${esc(t.id)}">Concluir</button></div>`;
  const painel = (titulo, corpo, cls = '') => `<div class="panel ${cls}"><h3 style="margin-top:0">${titulo}</h3>${corpo}</div>`;
  const resolver = [
    ...apoio.map(x => [x.area === 'clubi' ? 'clubi:suporte' : 'jornada', `Pedido de ajuda: ${x.subject || x.email}`]),
    ...pedidos.map(x => ['clubi:entradas', `À espera de entrar no CLUBI: ${x.email}`]),
    ...falhas.map(x => ['vendas', `Encomenda ${x.ref}: pagamento ${x.payment_status}`])
  ];
  lugar.innerHTML = `<div class="bar"><button type="button" class="btn" id="hj-grupo">Mensagem para grupo (WhatsApp)</button><button type="button" class="btn ghost" id="hj-nova">Nova tarefa</button></div>`
    + (atrasadas.length ? painel(`Tarefas atrasadas (${atrasadas.length})`, atrasadas.map(linha).join(''), 'warn') : '')
    + painel(`Tarefas a fazer (${proximas.length})`, proximas.map(linha).join('') || '<p class="muted">Nada marcado.</p>')
    + (resolver.length ? painel(`A resolver (${resolver.length})`, resolver.map(([k, t]) => `<p><button type="button" class="btn ghost" data-ir="${k}">${esc(t)}</button></p>`).join('')) : '')
    + (encontros.length ? painel('Encontros do CLUBI', encontros.map(e => `<p><b>${dt(e.inicio)}</b> · ${esc(e.titulo)}</p>`).join('')) : '');
  const voltar = () => go('alertas');
  $$('[data-ir]', lugar).forEach(b => b.onclick = () => { const [t, a] = b.dataset.ir.split(':'); go(t, a); });
  $$('[data-t]', lugar).forEach(b => b.onclick = () => concluir(tarefas.find(t => String(t.id) === b.dataset.t)));
  const marcar = (nome, assunto, quando, contacto) => q(sb.from('agendamentos').insert({ nome, contacto: contacto || null, assunto, inicio: quando.toISOString(), fim: new Date(+quando + 18e5).toISOString(), estado: 'confirmado', natureza: 'tarefa', lembrete_min: 0 }));
  $('#hj-nova').onclick = () => {
    openModal('<h2>Nova tarefa</h2><form id="nt"><label>O que fazer<input name="assunto" required maxlength="200"></label><label>Com quem (opcional)<input name="nome" maxlength="120"></label><label>Quando<input name="quando" type="datetime-local" required></label><button class="btn">Guardar</button></form>');
    const f = $('#nt'); f.onsubmit = e => { e.preventDefault(); run(async () => { await marcar(f.elements.nome.value.trim() || f.assunto.value.trim(), f.assunto.value.trim(), new Date(f.quando.value)); closeModal(); toast('Tarefa guardada.'); voltar(); }); };
  };
  function concluir(t) {
    openModal(`<h2>${esc(t.assunto || t.nome)}</h2><p class="muted">${esc(t.nome || '')} ${esc(t.contacto || '')}</p><form id="ct"><label>Resultado do contacto<textarea name="resultado" rows="3" maxlength="500"></textarea></label><label>Próxima etapa (opcional)<input name="proxima" maxlength="200"></label><label>Quando<input name="quando" type="datetime-local"></label><button class="btn">Marcar como feita</button></form>`);
    const f = $('#ct'); f.onsubmit = e => { e.preventDefault(); run(async () => {
      const prox = f.proxima.value.trim(), res = f.resultado.value.trim();
      if (prox && !f.quando.value) return toast('Diz quando é a próxima etapa.', true);
      if (prox) await marcar(t.nome, prox, new Date(f.quando.value), t.contacto);
      await q(sb.from('agendamentos').update({ feito: true, ...(res ? { notas: [t.notas, res].filter(Boolean).join('\n') } : {}) }).eq('id', t.id));
      closeModal(); toast('Tarefa concluída.'); voltar();
    }); };
  }
  $('#hj-grupo').onclick = () => run(() => window.HojeGrupo(A));
};

/* Grupos do WhatsApp: o WhatsApp não deixa enviar sozinho nem preencher um grupo por ligação.
   Fica: escolher o grupo dentro do WhatsApp (mensagem já escrita) ou copiar e abrir o grupo guardado. Os grupos guardam-se no Playbook. */
window.HojeGrupo = async function (A) {
  const { sb, $, $$, esc, q, run, toast, openModal } = A, CAT = 'Grupos WhatsApp';
  const todos = (await sb.from('playbook').select('id,title,body,category').eq('active', true).order('sort')).data || [];
  const grupos = todos.filter(p => p.category === CAT), modelos = todos.filter(p => p.category !== CAT);
  openModal(`<h2>Mensagem para grupo</h2><label>Do playbook<select id="gm"><option value="">Escrever nova</option>${modelos.map((p, i) => `<option value="${i}">${esc(p.title)}</option>`).join('')}</select></label><label>Mensagem<textarea id="gt" rows="6"></textarea></label><p class="muted small">Variáveis: [Data] [Link do Clube]</p>
    <p><button type="button" class="btn" id="gw">Escolher o grupo no WhatsApp</button></p>
    <h3>Os meus grupos</h3>${grupos.map(g => `<div class="hj-linha"><button type="button" data-g="${esc(g.id)}"><b>${esc(g.title)}</b><small>Copiar a mensagem e abrir o grupo</small></button><button type="button" class="btn ghost" data-x="${esc(g.id)}">Retirar</button></div>`).join('') || '<p class="muted">Ainda não guardaste nenhum grupo.</p>'}
    <form id="gn"><label>Nome do grupo<input name="nome" required maxlength="80"></label><label>Ligação de convite<input name="link" type="url" required pattern="https://chat\\.whatsapp\\.com/.+" placeholder="https://chat.whatsapp.com/..."></label><button class="btn ghost">Guardar grupo</button></form>`);
  const texto = () => { const t = $('#gt').value.trim(); if (!t) { toast('Escreve primeiro a mensagem.', true); $('#gt').focus(); return ''; } return t.replaceAll('[Data]', new Date().toLocaleDateString('pt-PT')).replaceAll('[Link do Clube]', location.origin + '/clubi/entrar/'); };
  $('#gm').onchange = e => { if (e.target.value !== '') $('#gt').value = modelos[e.target.value].body; };
  $('#gw').onclick = () => { const t = texto(); if (t) window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); };
  $$('[data-g]').forEach(b => b.onclick = () => {
    const t = texto(); if (!t) return;
    const g = grupos.find(x => String(x.id) === b.dataset.g);
    navigator.clipboard?.writeText(t).then(() => toast('Mensagem copiada. Cola no grupo.'), () => toast('Copia a mensagem à mão.', true));
    window.open(g.body, '_blank', 'noopener');
  });
  $$('[data-x]').forEach(b => b.onclick = () => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmar'; return; } run(async () => { await q(sb.from('playbook').delete().eq('id', b.dataset.x)); await window.HojeGrupo(A); }); });
  const f = $('#gn'); f.onsubmit = e => { e.preventDefault(); run(async () => {
    await q(sb.from('playbook').insert({ slug: 'grupo-' + Date.now(), title: f.elements.nome.value.trim(), category: CAT, body: f.link.value.trim() }));
    const escrito = $('#gt').value; await window.HojeGrupo(A); $('#gt').value = escrito;
  }); };
};
