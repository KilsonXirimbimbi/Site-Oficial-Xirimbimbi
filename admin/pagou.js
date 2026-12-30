/* Pergunta se cada encomenda já foi paga; guarda os dados de pagamento mostrados ao cliente. */
window.Pagou = async sb => {
  const el = (t, x) => { const n = document.createElement(t); if (x != null) n.textContent = x; return n; };
  const botao = (x, f, k = 'btn') => { const b = el('button', x); b.type = 'button'; b.className = k; b.onclick = f; return b; };
  const janela = () => { const d = el('dialog'); d.className = 'panel pg'; d.onclose = () => d.remove(); document.body.append(d); return d; };
  async function dados() {
    const d = janela(), r = await sb.from('pagamento_dados').select('*');
    d.append(el('h2', 'Dados de pagamento'));
    if (r.error) d.append(el('p', 'Corre primeiro o SQL fase-31.'));
    else for (const [tipo, nome] of [['book', 'Livro'], ['journey', 'Jornada'], ['season', 'Novas temporadas']]) {
      const x = r.data.find(y => y.tipo === tipo) || {}, f = el('form'), ent = el('input'), refs = el('textarea'), msg = el('small');
      ent.value = x.entidade || ''; refs.value = x.referencias || ''; refs.rows = 3;
      const l1 = el('label', 'Entidade'), l2 = el('label', 'Referências do banco (uma por linha)'); l1.append(ent); l2.append(refs);
      const ok = el('button', 'Guardar'); ok.className = 'btn';
      f.append(el('h3', nome), l1, l2, ok, msg);
      f.onsubmit = async e => { e.preventDefault(); const g = await sb.from('pagamento_dados').upsert({ tipo, entidade: ent.value.trim(), referencias: refs.value.trim() }); msg.textContent = g.error ? ' Não foi possível guardar.' : ' Guardado.'; };
      d.append(f);
    }
    d.append(botao('Fechar', () => d.close(), 'btn ghost')); d.showModal();
  }
  const menu = document.querySelector('#side');
  if (menu && !menu.querySelector('.pg-menu')) menu.append(botao('Dados de pagamento', dados, 'btn ghost pg-menu'));
  const r = await sb.from('orders').select('*,id,quantity,payment_reference,delivery_details,contacts(name),products(name)').eq('status', 'a_aguardar_pagamento').in('payment_status', ['pendente', 'referencia_enviada']).order('created_at').limit(20);
  // Cada encomenda só é perguntada uma vez por dia (guardado na base; sem a coluna, neste aparelho).
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Luanda' }).format(new Date());
  let vistos = {}; try { vistos = JSON.parse(localStorage.getItem('xiri-pagou') || '{}'); } catch {}
  const fila = (r.data || []).filter(o => o.confirmacao_pedida_em !== hoje && vistos[o.id] !== hoje);
  (function perguntar() {
    const o = fila.shift(); if (!o) return;
    const d = janela(), seguir = () => { d.close(); perguntar(); }, erro = el('p');
    vistos[o.id] = hoje; try { localStorage.setItem('xiri-pagou', JSON.stringify(vistos)); } catch {}
    if ('confirmacao_pedida_em' in o) sb.from('orders').update({ confirmacao_pedida_em: hoje }).eq('id', o.id).then(() => {});
    d.append(el('h2', 'Já pagou?'), el('p', `${o.contacts?.name || 'Sem nome'}: ${o.quantity || 1} x ${o.products?.name || 'produto'}`), el('p', o.payment_reference ? 'Referência: ' + o.payment_reference : ''), erro,
      botao('Sim, confirmar pagamento', async () => { if (!confirm('Confirmas que o dinheiro entrou na conta?')) return; const g = await sb.from('orders').update({ payment_status: 'pago', status: 'pago' }).eq('id', o.id); if (g.error) { erro.textContent = 'Não foi possível guardar.'; return; } seguir(); }),
      botao('Ainda não', seguir, 'btn ghost'), botao('Ver depois', () => d.close(), 'btn ghost'));
    d.showModal();
  })();
};
