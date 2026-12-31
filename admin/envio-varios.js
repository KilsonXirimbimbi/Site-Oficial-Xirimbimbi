/* Enviar a várias pessoas: escolhe no painel, abre o WhatsApp de cada uma com a mensagem escrita. */
(() => {
  let sb;
  const el = (t, x = '', c = '') => { const n = document.createElement(t); if (x) n.textContent = x; if (c) n.className = c; return n; };
  const rot = (t, n) => { const l = el('label', t); l.append(n); return l; };
  window.XiriVarios = async () => {
    const cfg = window.SITE_CONFIG;
    sb = sb || window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    const modal = document.querySelector('#modal'), corpo = document.querySelector('#modal-body');
    corpo.textContent = ''; modal.hidden = false;
    corpo.append(el('h2', 'Enviar a várias pessoas'));
    const { data, error } = await sb.from('contacts').select('id,name,phone,consent_marketing').not('phone', 'is', null).order('name').limit(1000);
    if (error) return corpo.append(el('p', 'Não foi possível ler os contactos: ' + error.message));
    const vistos = new Set(), gente = data.filter(c => { const n = window.XiriNumero(c.phone); return n && !vistos.has(n) && vistos.add(n); });
    const busca = el('input'); busca.type = 'search'; busca.placeholder = 'Procurar nome ou número';
    const todos = el('button', 'Marcar todos', 'btn ghost'); todos.type = 'button';
    const lista = el('div'); lista.style.cssText = 'max-height:34vh;overflow:auto;margin:8px 0';
    const marcados = new Set();
    const linhas = gente.map(c => {
      const l = el('label'), v = el('input'); v.type = 'checkbox';
      l.style.cssText = 'display:flex;gap:10px;align-items:center;min-height:44px'; v.style.cssText = 'width:20px;height:20px;flex:none';
      l.append(v, el('span', (c.name || c.phone) + (c.consent_marketing ? '' : ' · sem consentimento para campanhas')));
      v.onchange = () => { v.checked ? marcados.add(c) : marcados.delete(c); repor(); };
      lista.append(l); return { c, l, v };
    });
    if (!gente.length) lista.append(el('p', 'Não há contactos com número válido.'));
    busca.oninput = () => { const t = busca.value.toLowerCase(); linhas.forEach(x => { x.l.style.display = `${x.c.name} ${x.c.phone}`.toLowerCase().includes(t) ? 'flex' : 'none'; }); };
    todos.onclick = () => { const ver = linhas.filter(x => x.l.style.display !== 'none'), sim = !ver.every(x => x.v.checked); ver.forEach(x => { x.v.checked = sim; x.v.onchange(); }); };
    const texto = el('textarea'); texto.rows = 4; texto.value = 'Olá, {nome}.\n\n'; texto.style.width = '100%';
    const enviar = el('button', '', 'btn'); enviar.type = 'button';
    const estado = el('p'); estado.setAttribute('role', 'status');
    let fila = [], i = 0;
    function repor() { fila = []; i = 0; enviar.disabled = !marcados.size; enviar.textContent = marcados.size ? `Começar envio (${marcados.size})` : 'Marca as pessoas'; estado.textContent = ''; }
    enviar.onclick = () => {
      if (!fila.length) fila = [...marcados];
      const c = fila[i], msg = window.XiriTexto(texto.value, c.name).trim();
      if (!msg) return void (estado.textContent = 'Escreve a mensagem.');
      window.open(window.XiriLigacaoWA(c.phone, msg), '_blank', 'noopener');
      sb.auth.getSession().then(({ data }) => sb.from('interactions').insert({ contact_id: c.id, channel: 'whatsapp', direction: 'nota', body: 'Aberto no WhatsApp: ' + msg, author: data.session?.user.id }));
      i++;
      if (i < fila.length) { enviar.textContent = `Seguinte: ${fila[i].name || fila[i].phone} (${i + 1} de ${fila.length})`; estado.textContent = 'Envia no WhatsApp, volta aqui e toca em Seguinte.'; }
      else { enviar.disabled = true; enviar.textContent = 'Terminado'; estado.textContent = `${fila.length} conversa(s) abertas.`; }
    };
    corpo.append(busca, todos, lista, rot('Mensagem ({nome} põe o primeiro nome)', texto), enviar, estado);
    repor();
  };
})();
