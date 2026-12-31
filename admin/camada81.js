/* Fase 81: quadrados do Hoje e nota interna, sem substituir os ficheiros do painel. */
(() => {
  let sb;
  const base = () => sb = sb || window.supabase.createClient(window.SITE_CONFIG.SUPABASE_URL, window.SITE_CONFIG.SUPABASE_ANON_KEY);
  const el = (t, x = '', c = '') => { const n = document.createElement(t); if (x) n.textContent = x; if (c) n.className = c; return n; };

  async function hoje() {
    const v = document.querySelector('#view'), h = v?.querySelector('h2');
    if (!h || h.textContent.trim() !== 'Hoje' || v.querySelector('.hj-cartoes')) return;
    const caixa = el('div'), cartoes = el('div', '', 'hj-cartoes'), lista = el('div');
    caixa.append(cartoes, lista); (h.closest('.hj-topo') || h).after(caixa);
    const chip = [...v.querySelectorAll('button:not(.ghost)')].map(b => b.textContent.trim()).find(t => ['Semana', 'Mês', 'Ano'].includes(t));
    const ini = new Date(); ini.setHours(0, 0, 0, 0);
    if (chip === 'Semana') ini.setDate(ini.getDate() - 6); if (chip === 'Mês') ini.setDate(1); if (chip === 'Ano') ini.setMonth(0, 1);
    const [c, o, s] = await Promise.all([
      base().from('contacts').select('id,name,email,phone,status,origin,created_at,last_contact_at').order('created_at', { ascending: false }).limit(5000),
      base().from('orders').select('contact_id,ref,contacts(name,phone),products(name)').eq('payment_status', 'pendente').neq('status', 'cancelado').limit(200),
      base().from('contacto_servicos').select('*').limit(1000)]);
    if (c.error) return lista.append(el('p', 'Não foi possível ler os contactos: ' + c.error.message));
    const nome = x => x?.name || x?.email || x?.phone || 'Sem nome', de = id => c.data.find(x => x.id === id);
    const dias = x => Math.floor((Date.now() - new Date(x.last_contact_at || x.created_at)) / 864e5);
    const grupos = [
      ['Retomar', c.data.filter(x => /interess|processo|aguarda/.test(x.status) && dias(x) >= 2).map(x => [nome(x), `há ${dias(x)} dias`, x.phone])],
      ['Confirmar', (o.data || []).map(x => [nome(x.contacts), `${x.products?.name || 'encomenda'} · ${x.ref || ''}`, x.contacts?.phone])],
      ['Novos', c.data.filter(x => new Date(x.created_at) >= ini).map(x => [nome(x), x.origin || '', x.phone])],
      ['Receber', (s.data || []).filter(x => x.estado !== 'cancelado' && Number(x.pago) < Number(x.valor)).map(x => [nome(de(x.contact_id)), `${x.valor - x.pago} ${x.moeda} · ${x.nome}`, de(x.contact_id)?.phone])]];
    const mostrar = i => {
      [...cartoes.children].forEach((b, n) => b.classList.toggle('on', n === i));
      lista.textContent = '';
      grupos[i][1].slice(0, 20).forEach(([n, d, tel]) => {
        const l = el('div', '', 'hj-linha'), b = el('button'); b.type = 'button'; b.append(el('b', n), el('small', d)); l.append(b);
        const url = window.XiriLigacaoWA(tel);
        if (url) { const a = el('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', 'WhatsApp de ' + n); a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>'; l.append(a); }
        lista.append(l);
      });
      if (!grupos[i][1].length) lista.append(el('p', 'Nada pendente.', 'muted'));
    };
    grupos.forEach(([t, l], i) => { const b = el('button'); b.type = 'button'; b.append(el('b', String(l.length)), t); b.onclick = () => mostrar(i); cartoes.append(b); });
    mostrar(Math.max(0, grupos.findIndex(g => g[1].length)));
  }

  // A nota interna passou para uma tabela só do dono; aqui volta a aparecer no pedido.
  async function nota() {
    const m = document.querySelector('#modal-body'), t = m?.querySelector('textarea[name=admin_note]');
    if (!t || t.dataset.nota) return;
    t.dataset.nota = '1';
    const r = await base().from('journey_support_requests').select('id').eq('subject', m.querySelector('h2').textContent).eq('message', m.querySelector('.panel p').textContent).limit(1);
    const id = r.data?.[0]?.id; if (!id) return;
    const n = await base().from('support_notas').select('nota').eq('request_id', id).limit(1);
    const antiga = n.data?.[0]?.nota; if (!antiga) return;
    if (!t.value) t.value = antiga;
    t.form.addEventListener('submit', () => { if (!t.value.trim()) base().from('support_notas').delete().eq('request_id', id).then(() => {}); });
  }

  const ligar = (sel, fn) => { const n = document.querySelector(sel); if (n && !n.dataset.c81) { n.dataset.c81 = '1'; new MutationObserver(fn).observe(n, { childList: true, subtree: true }); fn(); } };
  const tudo = () => { ligar('#view', hoje); ligar('#modal-body', nota); };
  new MutationObserver(tudo).observe(document.querySelector('#app'), { childList: true }); tudo();
})();
