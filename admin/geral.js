/* Área "Geral": números do negócio por período, comparados com o período anterior. */
window.Geral = async function geral(vista, { sb, esc }, per = 'mes', de, ate) {
  const agora = new Date(), dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  let a = per === 'hoje' ? dia : per === 'semana' ? new Date(dia - 6 * 864e5) : per === 'ano' ? new Date(agora.getFullYear(), 0, 1) : new Date(agora.getFullYear(), agora.getMonth(), 1), b = agora;
  if (per === 'intervalo') { a = de ? new Date(de + 'T00:00') : a; b = ate ? new Date(ate + 'T23:59') : agora; }
  const antes = new Date(a - (b - a));
  const ler = async q => { try { const r = await q; return r.error ? null : r.data; } catch { return null; } };
  const [ct, en, mb, ac] = await Promise.all([
    ler(sb.from('contacts').select('created_at').gte('created_at', antes.toISOString()).limit(10000)),
    ler(sb.from('orders').select('created_at,payment_confirmed_at,payment_status,amount_kz,quantity,products(kind)').limit(10000)),
    ler(sb.from('clubi_membros').select('entrou_em,estado').limit(10000)),
    ler(sb.from('journey_entitlements').select('created_at,status').limit(10000))]);
  const n = v => Math.round(v).toLocaleString('pt-PT');
  const no = (lista, campo, de_, ate_) => lista.filter(x => { const t = new Date(x[campo]); return t >= de_ && t <= ate_; });
  const soma = (l, f) => l.reduce((t, x) => t + Number(f(x) || 0), 0);
  const cartao = (titulo, fonte, campo, f, nota) => {
    if (!fonte) return `<div class="panel"><p class="muted small">${titulo}</p><h3>—</h3><p class="small">Não foi possível ler.</p></div>`;
    const v = f(no(fonte, campo, a, b)), p = f(no(fonte, campo, antes, new Date(a - 1)));
    return `<div class="panel"><p class="muted small">${titulo}</p><h3 style="font-size:2rem;margin:4px 0;color:#e7bd48">${n(v)}</h3><p class="small">antes: ${n(p)}</p><p class="muted small">${nota}</p></div>`;
  };
  const pagas = en && en.filter(o => o.payment_status === 'pago');
  const activos = mb && mb.filter(m => m.estado === 'activo').length;
  vista.innerHTML = `<h2>Geral</h2><div class="bar chips">${[['hoje', 'Hoje'], ['semana', '7 dias'], ['mes', 'Mês'], ['ano', 'Ano'], ['intervalo', 'Intervalo']].map(([k, t]) => `<button type="button" class="btn${k === per ? '' : ' ghost'}" data-p="${k}" aria-pressed="${k === per}">${t}</button>`).join('')}</div>
    ${per === 'intervalo' ? `<form class="row" id="g-int"><label>De<input type="date" name="de" value="${esc(de || '')}" required></label><label>Até<input type="date" name="ate" value="${esc(ate || '')}" required></label><button class="btn">Ver</button></form>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px">
    ${cartao('Receita confirmada (Kz)', pagas, 'payment_confirmed_at', l => soma(l, o => o.amount_kz), 'Encomendas pagas. Não inclui Hotmart.')}
    ${cartao('Encomendas pagas', pagas, 'payment_confirmed_at', l => l.length, 'Pela data da confirmação.')}
    ${cartao('Livros vendidos', pagas, 'payment_confirmed_at', l => soma(l.filter(o => o.products?.kind === 'book'), o => o.quantity), 'Unidades pagas.')}
    ${cartao('Por confirmar', en && en.filter(o => o.payment_status === 'pendente'), 'created_at', l => l.length, 'Ainda não são receita.')}
    ${cartao('Contactos novos', ct, 'created_at', l => l.length, 'Fichas criadas.')}
    ${cartao('Novos membros CLUBI', mb, 'entrou_em', l => l.length, activos == null ? '' : `${n(activos)} activos ao todo.`)}
    ${cartao('Novos acessos à Jornada', ac && ac.filter(x => x.status === 'active'), 'created_at', l => l.length, 'Acessos activos.')}
    </div>`;
  vista.querySelectorAll('[data-p]').forEach(x => x.onclick = () => geral(vista, { sb, esc }, x.dataset.p));
  const f = vista.querySelector('#g-int'); if (f) f.onsubmit = e => { e.preventDefault(); geral(vista, { sb, esc }, 'intervalo', f.de.value, f.ate.value); };
};
