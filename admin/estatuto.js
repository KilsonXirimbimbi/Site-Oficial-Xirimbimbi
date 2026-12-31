/* Painel "Estatuto da pessoa": gavião, Mestre, CLUBI e mensagem, com os ícones do site. */
window.Estatuto = (vista, { sb, toast, depois }) => {
  const svg = (d, fill) => `<svg viewBox="0 0 ${fill ? '48 48" fill="currentColor' : '24 24" fill="none" stroke="currentColor" stroke-width="1.8'}" aria-hidden="true">${d}</svg>`;
  const op = (tipo, nome, valor, icone, texto) => `<label class="es-op"><input type="${tipo}" name="${nome}" value="${valor}">${icone}<span>${texto}</span></label>`;
  const d = document.createElement('div'); d.className = 'panel';
  d.innerHTML = `<style>.es-l{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.es-op{position:relative;display:grid;justify-items:center;gap:4px;width:84px;padding:10px 4px;border:1px solid #76502a;border-radius:14px;cursor:pointer;font-size:.75rem;text-align:center}.es-op svg{width:34px;height:34px}.es-op input{position:absolute;opacity:0}.es-op:has(:checked){border-color:#e7bd48;background:rgba(231,189,72,.18);color:#e7bd48}.es-op:has(:focus-visible){outline:2px solid #e7bd48}</style>
    <h3 style="margin-top:0">Estatuto da pessoa</h3><form><label>E-mail<input name="email" type="email" required></label>
    <div class="es-l">${(window.XiriConta?.FASES || []).map(([n, s], i) => op('radio', 'gaviao', i, svg(s, true), n)).join('')}</div>
    <div class="es-l">${op('checkbox', 'mestre', 1, svg('<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6"/>'), 'Mestre')}${op('checkbox', 'clubi', 1, svg('<circle cx="9" cy="8" r="3"/><path d="M3 20c0-6 12-6 12 0M17 8v6m-3-3h6"/>'), 'CLUBI')}</div>
    <label>Código de amigo (se não entrou na palavra-passe)<input name="codigo" maxlength="40" autocapitalize="characters" autocomplete="off"></label><label>Mensagem<textarea name="mensagem" rows="3" maxlength="1000"></textarea></label><p class="muted small">Cada fase do gavião vale 10% de desconto por amigo.</p><p class="small" data-agora role="status"></p><button class="btn">Guardar e avisar</button></form>`;
  vista.querySelector('h2').after(d);
  const f = d.querySelector('form');
  const chamar = async corpo => { const { data: { session } } = await sb.auth.getSession();
    const r = await fetch('/api/admin/estatuto', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(corpo) });
    return { r, j: await r.json().catch(() => ({})) }; };
  // Mostra o que a pessoa já tem: assim não se baixa de compras reais nem se retira sem querer.
  let antes = null;
  const agora = d.querySelector('[data-agora]'), radios = () => f.querySelectorAll('[name=gaviao]');
  f.email.onchange = async () => {
    const mail = f.email.value.trim(); antes = null; agora.textContent = ''; radios().forEach(x => { x.disabled = false; x.checked = false; x.parentNode.style.opacity = 1; }); f.mestre.checked = f.clubi.checked = false;
    if (!mail) return;
    try { const { r, j } = await chamar({ email: mail, ver: true }); if (f.email.value.trim() !== mail) return; if (!r.ok) { agora.textContent = j.erro || ''; return; }
      antes = j; f.mestre.checked = j.mestre; f.clubi.checked = j.clubi;
      radios().forEach(x => { x.disabled = +x.value < j.reais; x.parentNode.style.opacity = x.disabled ? .35 : 1; x.checked = +x.value === j.fase; });
      agora.textContent = `Agora: ${j.fase * 10}% de desconto, ${j.reais} compra(s) real(is). Desmarcar Mestre ou CLUBI retira.`;
    } catch { agora.textContent = 'Não foi possível ler o estado actual.'; }
  };
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('button'), x = new FormData(f); b.disabled = true;
    try {
      const muda = n => antes ? (f[n].checked === antes[n] ? null : f[n].checked) : (f[n].checked || null);
      const g = x.has('gaviao') ? Number(x.get('gaviao')) : null;
      const mestre = muda('mestre'), clubi = muda('clubi');
      if ((mestre === false || clubi === false) && b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Toca outra vez para retirar'; return; }
      delete b.dataset.conf; b.textContent = 'Guardar e avisar';
      const { r, j } = await chamar({ email: x.get('email'), gaviao: antes && g === antes.fase ? null : g, mestre, clubi, codigo: x.get('codigo'), mensagem: x.get('mensagem') });
      if (!r.ok) return toast(j.erro || 'Não foi possível guardar.', true);
      const falha = [!j.comunidade && 'o aviso na comunidade', !j.email && 'o e-mail (' + (j.motivo || '') + ')'].filter(Boolean).join(' e ');
      toast(falha ? 'Guardado, mas falhou ' + falha + '.' : 'Guardado. Avisada na comunidade e por e-mail.', !!falha); if (!falha) { f.reset(); antes = null; agora.textContent = ''; radios().forEach(y => { y.disabled = false; y.parentNode.style.opacity = 1; }); depois?.(); }
    } catch { toast('Sem ligação. Tenta outra vez.', true); } finally { b.disabled = false; }
  };
};
