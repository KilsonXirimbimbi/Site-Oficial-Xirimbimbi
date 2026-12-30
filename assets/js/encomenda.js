// "Comprar em Angola": quantidade, nomes, referência e só depois o WhatsApp.
(() => {
  // Código de quem convidou (guardado ao abrir a ligação), para a equipa o registar.
  const codigoAmigo = () => { try { const k = localStorage.getItem('ref') || ''; return /^[A-Z0-9]{4}$/.test(k) ? '\nCódigo de amigo: ' + k : ''; } catch { return ''; } };
  const numero = String(window.SITE_CONFIG?.WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const el = (t, k, x) => { const n = document.createElement(t); if (k) n.className = k; if (x != null) n.textContent = x; return n; };
  const botao = (x, f, k = 'en-b') => { const b = el('button', k, x); b.type = 'button'; b.onclick = f; return b; };
  function abrir(tipo, temporada) {
    const jornada = tipo === 'journey', d = el('dialog', 'en'); let q = 1, pessoas = [], telefone = '';
    document.body.append(d); d.onclose = () => d.remove();
    const ecra = (titulo, ...partes) => d.replaceChildren(botao('×', () => d.close(), 'en-x'), el('h2', '', titulo), ...partes);
    function quantos() {
      const n = el('output', '', q), muda = v => { q = Math.min(10, Math.max(1, q + v)); n.textContent = q; };
      const l = el('div', 'en-q'); l.append(botao('−', () => muda(-1)), n, botao('+', () => muda(1)));
      ecra(jornada ? 'Quantos acessos?' : 'Quantos livros?', l, botao('Continuar', () => nomes(0)));
    }
    // Um nome de cada vez, até completar a quantidade.
    function nomes(i = 0) {
      const f = el('form'), p = pessoas[i] || {}, ultimo = i === q - 1;
      const campo = (rotulo, tipoC, valor, obrigatorio) => { const l = el('label', '', rotulo), c = el('input'); c.type = tipoC; c.value = valor || ''; c.required = obrigatorio; c.maxLength = 160; l.append(c); f.append(l); return c; };
      const n = campo('Nome', 'text', p.nome, jornada), m = jornada ? campo('E-mail', 'email', p.email, true) : null;
      const tel = jornada && ultimo ? campo('Telefone (opcional)', 'tel', telefone, false) : null;
      const erro = el('p', 'en-e'), ok = el('button', 'en-b', 'Continuar'); f.append(erro, ok);
      const seguir = async () => {
        pessoas[i] = { nome: n.value.trim(), email: m?.value.trim() || '' }; if (tel) telefone = tel.value;
        if (!ultimo) return nomes(i + 1);
        ok.disabled = true; ok.classList.add('en-gira'); ok.setAttribute('aria-busy', 'true'); erro.textContent = '';
        const r = await fetch('/api/encomenda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000), body: JSON.stringify({ tipo, temporada, quantidade: q, pessoas: pessoas.slice(0, q), telefone }) }).then(x => x.json()).catch(() => null);
        if (r?.ok) return pronto(r);
        ok.disabled = false; ok.classList.remove('en-gira'); ok.removeAttribute('aria-busy'); erro.textContent = r?.error || 'Não foi possível guardar. Tenta outra vez.';
      };
      f.onsubmit = e => { e.preventDefault(); seguir(); };
      const par = el('div', 'en-par'); par.append(botao('Voltar', () => i ? nomes(i - 1) : quantos(), 'en-s'), ...(jornada ? [] : [botao('Saltar', () => { n.value = ''; seguir(); }, 'en-s')]));
      ecra(q > 1 ? `Nome ${i + 1} de ${q}` : jornada ? 'Para quem?' : 'Que nome vai no livro?', f, par);
      n.focus();
    }
    function pronto(r) {
      const a = el('a', 'en-b', r.pagamento ? 'Enviar comprovativo no WhatsApp' : 'Falar no WhatsApp'); a.target = '_blank'; a.rel = 'noopener';
      a.href = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(`${r.pagamento ? 'Olá! Estou a fazer o pagamento e já vou mandar o comprovativo.\nReferência: ' + r.pagamento : 'Olá! Fiz um pedido no site e a referência não apareceu.'}\n${q} x ${r.produto}\n${r.lista}${codigoAmigo()}${telefone ? '\nTelefone: ' + telefone : ''}`);
      if (!r.pagamento) { a.textContent = 'Avisar a equipa'; return ecra('Referência indisponível', el('p', '', 'O teu pedido ficou guardado, mas não há referência para mostrar neste momento.'), a); }
      a.hidden = true;
      const dica = el('p', 'en-dica', 'Copia o código ou faz uma captura de ecrã.'), copiar = botao('', async () => {
        try { await navigator.clipboard.writeText(r.pagamento); dica.textContent = 'Copiado. Paga na app do banco ou no ATM. Também podes fazer uma captura de ecrã.'; } catch { dica.textContent = 'Faz uma captura deste ecrã.'; }
        copiar.classList.remove('pisca'); a.hidden = false; capt.remove();
      }, 'en-copia pisca');
      const capt = botao('Já fiz a captura', () => { copiar.classList.remove('pisca'); a.hidden = false; capt.remove(); dica.remove(); }, 'en-s');
      copiar.setAttribute('aria-label', 'Copiar referência');
      copiar.innerHTML = '<strong></strong><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V4h11v1"/></svg>';
      copiar.querySelector('strong').textContent = r.pagamento;
      const linhas = [r.entidade && 'Entidade: ' + r.entidade, r.valor && 'Valor: ' + Number(r.valor).toLocaleString('pt-PT') + ' Kz'].filter(Boolean).map(t => el('p', 'en-l', t));
      ecra('Referência para pagar', ...linhas, copiar, dica, capt, a);
    }
    quantos(); d.showModal();
  }
  window.XiriEncomenda = abrir;
  document.addEventListener('click', e => {
    const a = e.target.closest('#journey-buy-angola, #portal-buy-angola, #book-buy-angola, [data-buy="angola"], [data-jornada-wa], .lv-compra .btn-red, .lj-b .btn-red');
    if (!a || a.getAttribute('aria-disabled') === 'true') return;
    e.preventDefault(); e.stopPropagation(); abrir(a.id === 'journey-buy-angola' || a.id === 'portal-buy-angola' || a.hasAttribute('data-jornada-wa') ? 'journey' : 'book');
  }, true);
})();
