(async () => {
  const { publico, cliente, esc } = window.Clubi, f = document.getElementById('f'), el = f.elements;
  const erro = document.getElementById('erro'), botao = f.querySelector('button[type=submit]');
  const sb = window.supabase ? cliente() : null;
  const sessao = sb ? (await sb.auth.getSession()).data.session : null;
  if (sessao) { el.email.value = sessao.user.email; el.email.readOnly = true; el.nome.value = sessao.user.user_metadata?.display_name || ''; document.getElementById('conta').textContent = 'Vais associar a conta com que entraste.'; }
  else document.getElementById('conta').innerHTML = 'Já tens conta no site? <a href="/clubi/membros/">Entra primeiro</a> para a associar.';

  const mostrar = () => {
    const forma = f.querySelector('[name=forma]:checked')?.value;
    f.querySelectorAll('[data-so]').forEach(n => { n.hidden = n.dataset.so !== forma; });
    document.querySelector('[data-apoio]').hidden = f.querySelector('[name=apoiar]:checked')?.value !== 'sim';
  };
  f.addEventListener('change', mostrar);
  const q = new URLSearchParams(location.search), convite = q.get('convite');
  const via = f.querySelector(`[name=forma][value="${['convite', 'abertura', 'youtube'].includes(q.get('forma')) ? q.get('forma') : ''}"]`); if (via) { via.checked = true; mostrar(); }
  if (convite) { f.querySelector('[value=convite]').checked = true; el.codigo.value = convite; mostrar(); f.querySelector('fieldset').hidden = true; el.codigo.closest('label').hidden = true; }
  else if (!via) { f.querySelector('[value=abertura]').checked = true; mostrar(); }

  publico('rpc/clubi_publico', {}).then(c => {
    document.getElementById('vagas').textContent = c?.vagas ? `Há inscrições abertas: restam ${c.vagas.restam} vagas.` : 'Sem vagas abertas: o teu pedido fica à espera de autorização.';
    if (c?.apoio) document.getElementById('apoio').hidden = false;
  });

  const falha = m => { erro.textContent = m; erro.hidden = false; botao.disabled = false; };
  f.onsubmit = async e => {
    e.preventDefault(); erro.hidden = true;
    const d = Object.fromEntries(new FormData(f));
    if (!d.forma) return falha('Escolhe como queres entrar.');
    if (d.forma === 'convite' && !d.codigo.trim()) return falha('Escreve o código do convite.');
    if (d.forma === 'youtube' && !d.canal.trim()) return falha('Escreve o teu canal do YouTube.');
    if (!d.nome.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email.trim()) || !d.pais.trim()) return falha('Confirma o nome, o e-mail e o país.');
    if (!d.regras) return falha('Precisas de aceitar as regras.');
    botao.disabled = true;
    const headers = { 'Content-Type': 'application/json' };
    if (sessao) headers.Authorization = 'Bearer ' + sessao.access_token;
    const r = await fetch('/api/clubi/entrar', { method: 'POST', headers, body: JSON.stringify(d) }).then(x => x.json()).catch(() => null);
    if (!r?.ok) return falha(r?.error || 'Sem ligação. Tenta outra vez.');
    if (d.apoiar === 'sim') try { sessionStorage.setItem('clubi_apoiar', '1'); localStorage.setItem('clubi_apoiar', '1'); } catch {}
    if (r.espera) { f.hidden = true; document.getElementById('estado').innerHTML = '<div class="c-cartao"><h2>Pedido recebido</h2><p>Quando for autorizado, recebes a ligação por e-mail.</p></div>'; return; }
    if (r.concluir) { location.href = '/clubi/membros/'; return; }
    f.hidden = true;
    document.getElementById('estado').innerHTML = `<div class="c-cartao"><h2>Vê o teu e-mail</h2><p>Enviámos uma ligação para ${esc(d.email.trim())}. Abre-a para concluíres a entrada. Vale a reserva durante 48 horas.</p></div>`;
  };
})();
