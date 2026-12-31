/* Antes de abrir a Amazon: e-mail opcional. "Pular" segue sem guardar contacto. */
(() => {
  'use strict';
  const SEL = '#book-buy-amazon,.lj-az,#amazon-button,[data-amazon]';
  const sessao = () => { try { let s = sessionStorage.getItem('xiri-s'); if (!s) sessionStorage.setItem('xiri-s', s = crypto.randomUUID()); return s; } catch { return null; } };
  let info = null;
  const ler = () => info ||= fetch('/api/amazon').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  document.addEventListener('pointerover', e => { if (e.target.closest?.(SEL)) ler(); }, { passive: true });
  document.addEventListener('click', async e => {
    const a = e.target.closest?.(SEL); if (!a) return;
    const h = a.getAttribute('href') || '', base = /^https:/.test(h) ? h : window.SITE_CONFIG?.JUDAS_AMAZON_URL || '';
    if (!/^https:\/\//.test(base)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const i = await ler();
    const d = document.createElement('dialog'); d.className = 'az-d';
    d.innerHTML = `<form novalidate><button type="button" class="az-x" aria-label="Fechar">×</button><h2>Queres receber novidades?</h2>${i.recolher === false ? '' : `<p>Próximos livros, projectos e actividades do Xirimbimbi, directamente no teu e-mail.</p><label>O teu endereço de e-mail<input type="email" name="email" autocomplete="email" inputmode="email"></label><p class="az-n">Ao avançar, aceitas receber estas novidades e uma mensagem sobre esta compra. Podes cancelar quando quiseres.</p>`}
      ${i.link_fisico && i.link_kindle ? '<fieldset><label><input type="radio" name="formato" value="fisico" checked> Livro físico</label><label><input type="radio" name="formato" value="kindle"> Kindle</label></fieldset>' : ''}
      <p class="az-e" role="alert"></p><div>${i.recolher === false ? '' : '<button type="submit" class="az-sim">Avançar</button>'}<button type="button" class="az-nao">${i.recolher === false ? 'Ir para a Amazon' : 'Pular'}</button></div></form>`;
    document.body.append(d); d.showModal(); d.onclose = () => d.remove();
    const f = d.querySelector('form');
    const seguir = email => {
      const formato = f.elements.formato?.value || null;
      const destino = (formato === 'kindle' ? i.link_kindle : i.link_fisico) || base;
      const corpo = JSON.stringify({ acao: 'clique', id: crypto.randomUUID(), email, formato, destino, sessao: sessao(), origem: document.referrer || location.pathname });
      // Abre já, dentro do toque, para o telemóvel não bloquear; o registo segue em paralelo.
      fetch('/api/amazon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: true }).catch(() => {});
      window.open(destino, '_blank', 'noopener');
      d.close();
    };
    d.querySelector('.az-x').onclick = () => d.close();
    d.querySelector('.az-nao').onclick = () => seguir(null);
    f.onsubmit = ev => { ev.preventDefault(); const m = f.elements.email; if (!m.value.trim() || !m.checkValidity()) { d.querySelector('.az-e').textContent = 'Escreve um e-mail válido ou toca em Pular.'; return; } seguir(m.value.trim()); };
  }, true);
  const css = document.createElement('style');
  css.textContent = `.az-d{width:min(92vw,420px);padding:24px;border:1px solid #76502a;border-radius:22px;background:#2a1800;color:#f7f4ef;font:400 .95rem/1.5 Montserrat,sans-serif}.az-d::backdrop{background:rgba(0,0,0,.7)}
.az-d h2{margin:0 0 8px;color:#e7bd48;font:400 2rem/1 "Bebas Neue",sans-serif;letter-spacing:.02em}.az-d label{display:block;margin:10px 0}.az-d input[type=email]{display:block;box-sizing:border-box;width:100%;margin-top:6px;padding:13px;border:1px solid #76502a;border-radius:14px;background:#1a0f00;color:#fff;font:inherit;font-size:16px}
.az-d fieldset{border:0;padding:0;margin:0;display:flex;gap:18px}.az-n{font-size:.75rem;color:#cbbcae}.az-e{color:#ffb4a4;min-height:1em;margin:6px 0}.az-d form>div{display:flex;gap:10px}.az-d form>div button{flex:1;min-height:46px;border-radius:999px;border:1px solid #e7bd48;background:none;color:#f7f4ef;font:700 .95rem Montserrat,sans-serif;cursor:pointer}.az-d form>div .az-sim{background:#e7bd48;color:#2a1800}.az-x{float:right;background:none;border:0;color:#f7f4ef;font-size:1.6rem;cursor:pointer}`;
  document.head.append(css);
})();
