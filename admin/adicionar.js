/* Adicionar produto, serviço ou temporada; lembretes da agenda. */
window.Adicionar = ({ sb, esc }) => {
  const m = document.querySelector('#modal'), caixa = document.createElement('dialog'); caixa.className = 'panel ad';
  const fechar = () => caixa.close(); caixa.onclose = () => caixa.remove();
  const mostrar = (html, gravar) => {
    caixa.innerHTML = `${html}<p class="ad-erro" role="alert"></p><button type="button" class="btn ghost" data-fechar>Fechar</button>`;
    caixa.querySelector('[data-fechar]').onclick = fechar;
    const f = caixa.querySelector('form'); if (f) f.onsubmit = async e => { e.preventDefault(); const r = await gravar(Object.fromEntries(new FormData(f))); if (r.error) return caixa.querySelector('.ad-erro').textContent = r.error.message; fechar(); document.querySelector('#vl-pag')?.dispatchEvent(new Event('change')); };
  };
  mostrar('<h2>Adicionar</h2><div class="ad-op"><button type="button" class="btn" data-o="p">Produto</button><button type="button" class="btn" data-o="s">Serviço</button><button type="button" class="btn" data-o="t">Temporada da Jornada</button></div>');
  document.body.append(caixa); caixa.showModal();
  const campo = (rot, nome, extra = '') => `<label>${rot}<input name="${nome}" ${extra}></label>`;
  caixa.querySelector('[data-o="s"]').onclick = () => mostrar(`<h2>Novo serviço</h2><form>${campo('Nome', 'nome', 'required')}<button class="btn">Guardar</button></form>`, d => sb.from('servicos').insert({ nome: d.nome.trim() }));
  caixa.querySelector('[data-o="t"]').onclick = () => mostrar(`<h2>Nova temporada</h2><form>${campo('Número da temporada', 'numero', 'type="number" min="2" required')}${campo('ID do produto da nova turma na Hotmart', 'produto', 'required')}${campo('Ligação de compra (https)', 'link', 'type="url"')}<button class="btn">Ligar à turma</button></form><p>Depois escolhe a temporada em cada capítulo novo.</p>`,
    async d => { const ja = await sb.from('temporadas').select('numero').eq('numero', Number(d.numero)); if (ja.data?.length) return { error: { message: 'Essa temporada já existe. Muda-a em Conteúdo, A Série.' } }; return sb.from('temporadas').insert({ numero: Number(d.numero), hotmart_product_id: d.produto.trim(), ...(d.link ? { link: d.link } : {}) }); });
  caixa.querySelector('[data-o="p"]').onclick = () => { fechar(); const s = document.querySelector('#vl-pag'); s.value = 'produtos'; s.dispatchEvent(new Event('change')); let n = 40; (function esperar() { const b = document.querySelector('#view h2 ~ .bar #new'); if (b) b.click(); else if (n--) setTimeout(esperar, 100); })(); };
};

// Lembretes no ecrã. Com o painel fechado quem avisa é /api/lembretes; aqui não se repete o que o servidor já enviou.
window.Lembretes = (sb, toast) => {
  const feitos = new Set();
  const ver = async () => {
    const agora = Date.now(), r = await sb.from('agendamentos').select('*').gte('inicio', new Date(agora).toISOString()).lte('inicio', new Date(agora + 864e5).toISOString()).not('lembrete_min', 'is', null).neq('estado', 'cancelado');
    for (const a of r.data || []) {
      if (feitos.has(a.id) || a.lembrete_enviado || Date.parse(a.inicio) - a.lembrete_min * 6e4 > agora) continue;
      feitos.add(a.id);
      const texto = `${a.assunto}, às ${new Date(a.inicio).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`;
      toast('Lembrete: ' + texto);
      try { new Notification('Xirimbimbi', { body: texto }); } catch { /* sem permissão: fica o aviso no ecrã */ }
    }
  };
  ver(); setInterval(ver, 60000);
};
