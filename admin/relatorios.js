// Relatório de qualquer área: PDF (pela impressão) e tabelas em CSV.
(() => {
const montar = () => { const v = document.getElementById('view'); if (!v || document.querySelector('.rel')) return;
const bar = document.createElement('div'); bar.className = 'bar vd-nao';
const botao = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost'; b.textContent = t; b.onclick = f; bar.append(b); };
botao('Baixar relatório (PDF)', () => { const t = document.title; if (v.querySelector('.vd') && v.dataset.rel) document.title = v.dataset.rel; window.print(); document.title = t; });
botao('Baixar tabelas (CSV)', () => {
  const linhas = [...v.querySelectorAll('table tr')].map(r => [...r.cells].map(c => { let t = c.innerText.trim(); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }).join(';'));
  if (!linhas.length) { bar.querySelector('span').textContent = 'Esta área não tem tabelas. Usa o PDF.'; return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.join('\n')], { type: 'text/csv' })); a.download = 'relatorio.csv'; a.click();
});
bar.append(document.createElement('span'));
bar.classList.add('rel'); v.after(bar); };
new MutationObserver(montar).observe(document.body, { childList: true, subtree: true }); montar();
})();
