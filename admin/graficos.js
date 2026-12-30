/* Crescimento do CLUBI e da Jornada: 12 meses, só com dados reais da base. */
window.Crescimento = (() => {
  const meses = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); return [d.toISOString().slice(0, 7), d.toLocaleDateString('pt-PT', { month: 'short' }).replace('.', '')]; });
  const ler = async p => { const r = await p; return r.error ? null : r.data; };
  // acumulado: total até ao fim de cada mês; senão, quantos houve em cada mês.
  function grafico(titulo, datas, acumulado) {
    const caixa = document.createElement('div'); caixa.className = 'panel';
    if (datas === null) { caixa.innerHTML = `<h3 style="margin-top:0">${titulo}</h3><p class="muted">Sem leitura destes dados.</p>`; return caixa; }
    const m = datas.filter(Boolean).map(d => String(d).slice(0, 7));
    const v = meses.map(([k]) => m.filter(x => (acumulado ? x <= k : x === k)).length), max = Math.max(1, ...v);
    caixa.innerHTML = `<h3 style="margin:0">${titulo}</h3><b style="font-size:2rem;color:#e7bd48">${acumulado ? m.length : v.reduce((a, b) => a + b, 0)}</b> <span class="muted small">${acumulado ? 'no total' : 'em 12 meses'}</span>
      <svg viewBox="0 0 312 108" style="width:100%;display:block" role="img" aria-label="${titulo}: ${meses.map(([, n], i) => n + ' ' + v[i]).join(', ')}">${v.map((n, i) => { const h = Math.round(n / max * 76); return `<rect x="${i * 26 + 4}" y="${90 - h}" width="18" height="${Math.max(h, 1)}" rx="4" fill="#e7bd48"/>${n ? `<text x="${i * 26 + 13}" y="${85 - h}" text-anchor="middle" font-size="9" fill="currentColor">${n}</text>` : ''}<text x="${i * 26 + 13}" y="104" text-anchor="middle" font-size="8" fill="currentColor" opacity=".7">${meses[i][1]}</text>`; }).join('')}</svg>`;
    return caixa;
  }
  function mostrar(alvo, graficos, marcos) {
    const g = document.createElement('div'); g.className = 'grid2'; g.append(...graficos);
    const p = document.createElement('div'); p.className = 'panel';
    p.innerHTML = '<h3 style="margin-top:0">Marcos</h3><div class="row">' + marcos.map(([nome, n, metas]) => { const feito = metas.filter(x => n >= x).pop(), prox = metas.find(x => n < x); return `<span class="pill ${feito ? 'active' : 'pendente'}">${nome}: ${feito ? feito + ' alcançado' : n}${prox ? ', próximo ' + prox : ''}</span>`; }).join(' ') + '</div>';
    alvo.append(g, p);
  }
  const col = (l, k) => l && l.map(x => x[k]);
  const junta = (...l) => l.every(x => x === null) ? null : l.flatMap(x => x || []);
  const DEGRAUS = [10, 25, 50, 100, 250, 500, 1000];
  async function clube(sb, alvo) {
    const t = (n, c) => ler(sb.from(n).select(c).limit(5000));
    const [mb, ap, po, ep, ex, la, co, vo, pr] = await Promise.all([t('clubi_membros', 'entrou_em,estado'), t('clubi_apoios', 'user_id,criado,estado'), t('clubi_posts', 'publicar_em,estado'), t('clubi_episodios', 'data,publicado'), t('clubi_exclusivos', 'data,publicado'), t('clubi_lancamentos', 'data,publicado'), t('clubi_comentarios', 'criado'), t('clubi_votos', 'criado'), t('clubi_presencas', 'actualizado,estado')]);
    const membros = mb && col(mb.filter(x => !['removido', 'saiu'].includes(x.estado)), 'entrou_em');
    const primeiros = {}; (ap || []).filter(x => x.estado === 'confirmado').forEach(x => { const k = x.user_id || x.criado; if (!primeiros[k] || x.criado < primeiros[k]) primeiros[k] = x.criado; });
    const posts = po && col(po.filter(x => x.estado === 'publicado' && Date.parse(x.publicar_em) <= Date.now()), 'publicar_em');
    const pub = l => l && col(l.filter(x => x.publicado), 'data');
    const conteudos = junta(pub(ep), pub(ex), pub(la));
    mostrar(alvo, [grafico('Membros', membros, true), grafico('Apoiantes', ap && Object.values(primeiros), true), grafico('Publicações', posts), grafico('Outros conteúdos', conteudos), grafico('Participação', junta(col(co, 'criado'), col(vo, 'criado'), pr && col(pr.filter(x => x.estado === 'confirmada'), 'actualizado')))],
      [['Membros', (membros || []).length, DEGRAUS], ['Publicações', (posts || []).length, [1, ...DEGRAUS]], ['Conteúdos', (conteudos || []).length, [1, ...DEGRAUS]]]);
  }
  async function jornada(sb, alvo) {
    const [ac, en, co, vd, ind] = await Promise.all([ler(sb.from('journey_entitlements').select('user_id,created_at,status').limit(5000)), ler(sb.from('orders').select('created_at,payment_status,products!inner(kind)').eq('products.kind', 'journey').limit(5000)), ler(sb.from('comentarios').select('criado').limit(5000)), ler(sb.from('perfis_videos').select('criado').limit(5000)), ler(sb.from('indicacoes').select('criada,valida').limit(5000))]);
    const um = {}; (ac || []).filter(x => x.status === 'active').forEach(x => { if (!um[x.user_id] || x.created_at < um[x.user_id]) um[x.user_id] = x.created_at; });
    const vendas = en && col(en.filter(x => x.payment_status === 'pago'), 'created_at'), convites = ind && col(ind.filter(x => x.valida), 'criada');
    mostrar(alvo, [grafico('Membros da Jornada', ac && Object.values(um), true), grafico('Vendas em Angola', vendas), grafico('Participação', junta(col(co, 'criado'), col(vd, 'criado'))), grafico('Entradas por convite', convites)],
      [['Membros', Object.keys(um).length, DEGRAUS], ['Vendas em Angola', (vendas || []).length, [1, ...DEGRAUS]], ['Convites', (convites || []).length, [1, ...DEGRAUS]]]);
  }
  return { clube, jornada };
})();

window.CrmOrigem = async (sb, alvo, esc) => {
  const ler = async (t, c) => { const todos = []; for (let i = 0; i < 20000; i += 1000) { const r = await sb.from(t).select(c).range(i, i + 999); if (r.error) return null; todos.push(...r.data); if (r.data.length < 1000) break; } return todos; };
  const [ct, cl, ac, pf] = await Promise.all([ler('contacts', 'email,origin'), ler('clubi_membros', 'email,estado'), ler('journey_entitlements', 'user_id,status'), ler('profiles', 'id,email')]);
  if (!ct || !alvo.isConnected) return;
  const m = e => String(e || '').trim().toLowerCase();
  const clube = cl && new Set(cl.filter(x => x.estado === 'activo').map(x => m(x.email)));
  const activos = ac && new Set(ac.filter(x => x.status === 'active').map(x => x.user_id));
  const jornada = ac && pf && new Set(pf.filter(p => activos.has(p.id)).map(p => m(p.email)));
  const o = new Map();
  ct.forEach(c => { const k = c.origin || 'Sem origem', l = o.get(k) || [0, 0, 0]; l[0]++; if (clube?.has(m(c.email))) l[1]++; if (jornada?.has(m(c.email))) l[2]++; o.set(k, l); });
  const lin = (r, v, total, k) => `<div class="cmp-l ${k}"><span>${r}</span><i><u style="width:${v === null ? 0 : v / total * 100}%"></u></i><b>${v === null ? '—' : v + ' de ' + total}</b></div>`;
  alvo.insertAdjacentHTML('afterbegin', `<div class="panel" id="crm-origem"><h3 style="margin-top:0">De onde vêm os contactos</h3>${[...o].sort((a, b) => b[1][0] - a[1][0]).map(([k, l]) => `<article class="cmp-c"><header><h4>Vieram por: ${esc(k)}</h4><em>${l[0]} ${l[0] === 1 ? 'contacto' : 'contactos'}</em></header>${lin('No CLUBI', clube ? l[1] : null, l[0], 'ag')}${lin('Na Jornada', jornada ? l[2] : null, l[0], 'an')}</article>`).join('') || '<p class="muted">Sem contactos.</p>'}</div>`);
};
