/* Vendas por classe, atalhos no menu e pesquisa na agenda. */
(() => {
  const q = s => document.querySelector(s);
  const botao = (texto, fazer) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = texto; b.onclick = fazer; return b; };
  function diagnostico() {
    q('#side [data-area="5"]').click();
    const t = q('#sub [data-tab="diag"]'); if (t) return t.click();
    const s = [...document.querySelectorAll('#sub select')].find(x => x.querySelector('[value="diag"]')); if (s) { s.value = 'diag'; s.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  const relatorio = () => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Baixar relatório (PDF)')?.click();
  function ver() {
    const lado = q('#side');
    if (lado && !lado.querySelector('.ex-atalhos')) { const d = document.createElement('div'); d.className = 'ex-atalhos'; d.append(botao('Relatório (PDF)', relatorio), botao('Diagnóstico', diagnostico)); lado.append(d); }
    const barra = q('.ag-barra');
    if (barra && !barra.querySelector('.ex-procura')) {
      const i = document.createElement('input'); i.type = 'search'; i.className = 'ex-procura'; i.placeholder = 'Procurar neste período'; i.setAttribute('aria-label', i.placeholder);
      i.oninput = () => { const t = i.value.trim().toLowerCase(); document.querySelectorAll('.ag .ev').forEach(e => { e.style.visibility = !t || (e.textContent + e.title).toLowerCase().includes(t) ? '' : 'hidden'; }); };
      barra.append(i);
    }
  }
  new MutationObserver(ver).observe(q('#app'), { childList: true, subtree: true }); ver();
})();
