/* Mestres da Jornada: lupa junto do nome e boas-vindas na primeira entrada. */
(() => {
'use strict';
const lupa = cls => `<svg class="lupa ${cls}" viewBox="0 0 100 100" role="img" aria-label="Mestre da Jornada"><circle class="aro" cx="42" cy="42" r="28" pathLength="1"/><path class="cabo" d="M63 63l24 24" pathLength="1"/><path class="brilho" d="M26 40a17 17 0 0 1 17-16"/><path class="estrela" d="M42 28l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z"/></svg>`;
// Música gerada no navegador. Se o telemóvel bloquear o som, começa no primeiro toque.
function musica() {
  const a = new (window.AudioContext || window.webkitAudioContext)();
  const nota = (f, t, d, v = .1) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, a.currentTime + t); g.gain.linearRampToValueAtTime(v, a.currentTime + t + .04); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + t + d); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + d); };
  [[392, 0, .25], [523, .22, .25], [659, .44, .25], [784, .66, .7], [659, 1.35, .25], [784, 1.6, 2.4], [880, 3.6, .5], [784, 4, .5], [1047, 4.5, 2]].forEach(x => nota(...x));
  [[262, 1.6], [330, 1.6], [392, 1.6], [349, 3.6], [262, 4.5], [330, 4.5], [392, 4.5]].forEach(([f, t]) => nota(f, t, 2.2, .05));
  return a;
}
// Anima sozinha e a lupa vai parar junto do nome.
function boasVindas(nome, alvo) {
  return new Promise(ok => {
    const d = document.createElement('div'); d.className = 'mestre-festa aberta'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Mestre da Jornada');
    d.innerHTML = `<div>${lupa('grande')}<h2></h2><p>Fazes parte das primeiras pessoas que se inscreveram.</p><p class="som" hidden>Toca no ecrã para ouvir a música.</p></div>`;
    d.querySelector('h2').textContent = (nome ? nome + ', és' : 'És') + ' Mestre da Jornada';
    for (let i = 0; i < 36; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * 1.8}s`; d.append(s); }
    document.body.append(d);
    let audio, tempo, fim = false;
    const voar = async () => {
      if (fim) return; fim = true;
      const g = d.querySelector('.lupa');
      if (alvo?.isConnected && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        alvo.scrollIntoView({ block: 'center' });
        const de = g.getBoundingClientRect(), para = alvo.getBoundingClientRect();
        if (para.width) {
          alvo.style.visibility = 'hidden';
          g.style.cssText = `position:fixed;left:${de.left}px;top:${de.top}px;width:${de.width}px;height:${de.height}px;margin:0;z-index:130;transform-origin:0 0`;
          document.body.append(g);
          d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
          await g.animate([{ transform: 'none' }, { transform: `translate(${para.left - de.left}px,${para.top - de.top}px) scale(${para.width / de.width})` }], { duration: 1300, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).finished;
          alvo.style.visibility = ''; g.remove();
        }
      }
      d.remove(); ok();
    };
    const seguir = ms => { clearTimeout(tempo); tempo = setTimeout(voar, ms); };
    try { audio = musica(); audio.resume(); } catch {}
    seguir(6500);
    setTimeout(() => { if (audio?.state === 'suspended') d.querySelector('.som').hidden = false; }, 400);
    d.onclick = () => { if (audio?.state === 'suspended') { audio.resume(); d.querySelector('.som').hidden = true; seguir(6500); } else voar(); };
  });
}
let estado, pronto = false;
window.XiriLupa = lupa;
window.XiriMestre = async (sb, c) => {
  estado ||= sb.rpc('sou_cria').then(r => r.data, () => null);
  if (!await estado) return;
  const h1 = c.querySelector('.hello h1'); if (h1 && !h1.querySelector('.lupa')) h1.insertAdjacentHTML('beforeend', lupa(''));
  if (pronto) return; pronto = true;
  const u = (await sb.auth.getUser()).data.user; if (!u || u.user_metadata?.mestre_visto) return;
  // Fica registado na conta antes de animar: acontece uma única vez, em qualquer dispositivo.
  const { error } = await sb.auth.updateUser({ data: { mestre_visto: true } }); if (error) return;
  await boasVindas(String(u.user_metadata?.full_name || '').split(' ')[0], h1?.querySelector('.lupa'));
};
})();
