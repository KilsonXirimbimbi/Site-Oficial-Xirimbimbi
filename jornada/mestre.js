/* Mestres da Jornada: lupa junto do nome e boas-vindas na primeira entrada. */
(() => {
'use strict';
const lupa = cls => `<svg class="lupa ${cls}" viewBox="0 0 100 100" role="img" aria-label="Mestre da Jornada"><circle class="aro" cx="42" cy="42" r="28" pathLength="1"/><path class="cabo" d="M63 63l24 24" pathLength="1"/><path class="brilho" d="M26 40a17 17 0 0 1 17-16"/><path class="estrela" d="M42 28l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z"/></svg>`;
// Fanfarra de vitória gerada no próprio navegador (sem ficheiro de música).
function fanfarra() {
  const a = new (window.AudioContext || window.webkitAudioContext)();
  const nota = (f, t, d, v = .12) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, a.currentTime + t); g.gain.linearRampToValueAtTime(v, a.currentTime + t + .04); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + d); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + d); };
  [[392, 0, .25], [523, .22, .25], [659, .44, .25], [784, .66, .7], [659, 1.35, .25], [784, 1.6, 2.4]].forEach(x => nota(...x));
  [262, 330, 392, 523].forEach(f => nota(f, 1.6, 2.8, .07));
  setTimeout(() => a.close(), 5000);
}
function boasVindas(nome) {
  return new Promise(ok => {
    const d = document.createElement('div'); d.className = 'mestre-festa'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<div><h2></h2><p>Fazes parte das primeiras pessoas que se inscreveram.</p><button type="button">Receber a minha lupa</button></div>`;
    d.querySelector('h2').textContent = (nome ? nome + ', és' : 'És') + ' Mestre da Jornada';
    const b = d.querySelector('button');
    b.onclick = () => {
      if (d.classList.contains('aberta')) { d.remove(); ok(); return; }
      try { fanfarra(); } catch {}
      d.classList.add('aberta'); d.firstChild.insertAdjacentHTML('afterbegin', lupa('grande'));
      for (let i = 0; i < 36; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * 1.8}s`; d.append(s); }
      b.textContent = 'Começar a Jornada';
    };
    document.body.append(d); b.focus();
  });
}
let estado, pronto = false;
window.XiriLupa = lupa;
window.XiriMestre = async (sb, c) => {
  estado ||= sb.rpc('sou_cria').then(r => r.data, () => null);
  if (!await estado) return;
  const h1 = c.querySelector('.hello h1'); if (h1 && !h1.querySelector('.lupa')) h1.insertAdjacentHTML('beforeend', lupa(''));
  if (pronto) return; pronto = true;
  const u = (await sb.auth.getSession()).data.session?.user; if (!u || u.user_metadata?.mestre_visto) return;
  await boasVindas(String(u.user_metadata?.full_name || '').split(' ')[0]);
  await sb.auth.updateUser({ data: { mestre_visto: true } });
};
})();
