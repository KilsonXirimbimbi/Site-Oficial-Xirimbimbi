// Partilha das áreas de membros: um toque abre logo as redes.
window.XiriPartilhar = (tipo, titulo, texto) => {
  const id = crypto.randomUUID(), x = String(texto || '').trim().slice(0, 600);
  const t = String(titulo || '').trim().slice(0, 160) || x.slice(0, 60) || tipo, url = location.origin + '/p/' + id;
  window.XiriSB.from('partilhas').insert({ id, tipo, titulo: t, texto: x }).then(r => { if (r.error) console.error(r.error); });
  // Telemóvel: a folha de partilha do próprio aparelho, com as redes instaladas.
  if (navigator.share) return void navigator.share({ title: t, url }).catch(e => { if (e.name !== 'AbortError') redes(t, url); });
  redes(t, url);
};
window.XiriPartilharJa = window.XiriPartilhar;
// Computador sem partilha própria: as redes em botões.
function redes(t, url) {
  const u = encodeURIComponent(url), m = encodeURIComponent(t);
  const d = document.createElement('dialog'); d.style.cssText = 'max-width:min(360px,92vw);border:1px solid #e7bd48;border-radius:22px;background:#38251f;color:#fff;padding:18px';
  const linha = document.createElement('div'); linha.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center';
  const estilo = 'display:inline-block;padding:11px 16px;border:1px solid #e7bd48;border-radius:999px;color:#fff;background:none;font:700 .9rem Montserrat,sans-serif;text-decoration:none;cursor:pointer';
  [['WhatsApp', 'https://wa.me/?text=' + m + '%20' + u], ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u], ['X', 'https://twitter.com/intent/tweet?text=' + m + '&url=' + u], ['Telegram', 'https://t.me/share/url?url=' + u + '&text=' + m]].forEach(([n, h]) => {
    const a = document.createElement('a'); a.textContent = n; a.href = h; a.target = '_blank'; a.rel = 'noopener'; a.style.cssText = estilo; a.onclick = () => d.close(); linha.append(a); });
  const botao = (n, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.style.cssText = estilo; b.onclick = () => f(b); linha.append(b); };
  botao('Copiar', b => navigator.clipboard.writeText(url).then(() => { b.textContent = 'Copiado'; }));
  botao('Fechar', () => d.close());
  d.onclose = () => d.remove(); d.append(linha); document.body.append(d); d.showModal();
}
